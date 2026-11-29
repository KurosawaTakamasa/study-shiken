/*
  採点（grading.ts）の単体テスト。
  1つの空欄・数値の完答・順不同・部分点・別解と、届いた解答の確かめ（回にない問題・空欄・選べない値を捨てる）を確かめる。
*/
import { describe, expect, it } from "vitest";

import { sampleDaimon, sampleShomon } from "./fixtures.test-helper";
import { gradeItem, gradeSet, isValidValue, parseAnswers, type GradableQuestion } from "./grading";
import type { QuestionBody, QuestionKey } from "./types";

/** body と key から、採点に使う形を作る（サーバーの処理と同じ作り方） */
function gradable(body: QuestionBody, key: QuestionKey): GradableQuestion {
  const groupSizes: Record<string, number> = {};
  for (const b of body.blocks) if (b.t === "group") groupSizes[b.id] = b.choices.length;
  return { id: body.id, area: body.area, points: body.points, blanks: body.blanks, groupSizes, key };
}

describe("gradeItem", () => {
  it("1つの空欄：合えば満点、違えば0点、マークなしは null", () => {
    const item = { blanks: ["ア"], answer: ["2"], points: 3 };
    expect(gradeItem(item, { ア: "2" })).toMatchObject({ earned: 3, correct: true, selected: ["2"] });
    expect(gradeItem(item, { ア: "1" })).toMatchObject({ earned: 0, correct: false });
    expect(gradeItem(item, {})).toMatchObject({ earned: 0, selected: [null] });
  });

  it("数値（完答）：全部の桁が合ったときだけ得点。桁の順が違えば0点", () => {
    const item = { blanks: ["イ", "ウ"], answer: ["1", "3"], points: 4 };
    expect(gradeItem(item, { イ: "1", ウ: "3" }).earned).toBe(4);
    expect(gradeItem(item, { イ: "1", ウ: "2" }).earned).toBe(0);
    expect(gradeItem(item, { イ: "3", ウ: "1" }).earned).toBe(0);
  });

  it("順不同・完答：順番が逆でも満点。1つだけ合っても0点", () => {
    const item = { blanks: ["カ", "キ"], answer: ["0", "2"], points: 4, order: "any" as const };
    expect(gradeItem(item, { カ: "2", キ: "0" }).earned).toBe(4);
    expect(gradeItem(item, { カ: "2", キ: "1" }).earned).toBe(0);
  });

  it("順不同・部分点：合った数だけ得点。同じ値を2つマークしても1つ分", () => {
    const item = { blanks: ["ク", "ケ"], answer: ["0", "2"], points: 6, order: "any" as const, scoring: "each" as const };
    expect(gradeItem(item, { ク: "2", ケ: "0" })).toMatchObject({ earned: 6, correct: true });
    expect(gradeItem(item, { ク: "2", ケ: "3" })).toMatchObject({ earned: 3, correct: false });
    expect(gradeItem(item, { ク: "2", ケ: "2" }).earned).toBe(3);
  });

  it("別解（alt）：answer と alt のうち、いちばん点の高いもので採点する", () => {
    const item = { blanks: ["コ"], answer: ["1"], alt: [["3"]], points: 2 };
    expect(gradeItem(item, { コ: "3" }).earned).toBe(2);
    expect(gradeItem(item, { コ: "1" }).earned).toBe(2);
  });
});

describe("parseAnswers・isValidValue", () => {
  const { body, key } = sampleDaimon();
  const q = gradable(body, key);

  it("回にない問題・ない空欄・選べない値・形の違う値を捨てる", () => {
    const parsed = parseAnswers(
      {
        "j1-9001": { ア: "2", イ: "9", ウ: "10", エ: "4", オ: 1, カ: "0", __proto__: { ア: "0" } },
        "j1-0000": { ア: "0" },
      },
      [q],
    );
    expect(parsed).toEqual({ "j1-9001": { ア: "2", イ: "9" } });
  });

  it("形の違う入力（null・配列・文字）は空の解答にする", () => {
    expect(parseAnswers(null, [q])).toEqual({});
    expect(parseAnswers([1, 2], [q])).toEqual({});
    expect(parseAnswers("x", [q])).toEqual({});
  });

  it("選択肢の番号は 01 のような書き方を認めない", () => {
    expect(isValidValue({ id: "ア", type: "choice", group: "g1" }, "01", { g1: 3 })).toBe(false);
    expect(isValidValue({ id: "ア", type: "choice", group: "g1" }, "2", { g1: 3 })).toBe(true);
    expect(isValidValue({ id: "イ", type: "digit" }, "9", {})).toBe(true);
  });
});

describe("gradeSet", () => {
  it("区切りごと・分野ごとの得点と、問題ごとの解説が入る", () => {
    const d = sampleDaimon();
    const s = sampleShomon("j1-9002", 1, "S01");
    const qs = [gradable(d.body, d.key), gradable(s.body, s.key)];
    const answers = parseAnswers({ "j1-9001": { ア: "1", イ: "0", ウ: "6", エ: "2", オ: "3" }, "j1-9002": { ア: "0" } }, qs);
    const r = gradeSet(
      [
        { slot: "1", title: "第1問", questionIds: ["j1-9002"] },
        { slot: "3", title: "第3問", questionIds: ["j1-9001"] },
      ],
      qs,
      answers,
    );
    expect(r.points).toBe(30);
    expect(r.earned).toBe(20); // ア 5 ＋ イウ 10 ＋ エオ 5（片方だけ）＋ 小問 0
    expect(r.sections).toEqual([
      { slot: "1", title: "第1問", points: 5, earned: 0 },
      { slot: "3", title: "第3問", points: 25, earned: 20 },
    ]);
    expect(r.byArea).toEqual([
      { area: 1, points: 5, earned: 0 },
      { area: 3, points: 25, earned: 20 },
    ]);
    // 結果の問題の並びは、区切りの順
    expect(r.questions.map((g) => g.id)).toEqual(["j1-9002", "j1-9001"]);
    expect(r.questions[1].expl).toEqual([{ t: "p", text: "解説" }]);
  });
});
