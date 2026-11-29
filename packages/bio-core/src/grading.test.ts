/*
  採点（grading.ts）の単体テスト。
  共通テストの形の採点（解答番号ごと・完答・順不同・部分点・未解答）と、画面から届いた解答の確かめ方を確かめます。
*/
import { describe, expect, test } from "vitest";

import { gradePart, gradeSet, parseAnswers } from "./grading";
import type { PartKey, PublicQuestion } from "./types";

/** テスト用の小問の正解（解説は1段落だけ） */
const key = (over: Partial<PartKey>): PartKey => ({
  no: 1,
  answer: [0],
  scoring: "each",
  points: 3,
  expl: [{ t: "p", text: "解説" }],
  ...over,
});

describe("gradePart：解答番号ごと（each）", () => {
  test("正解なら満点、違えば0点、未解答も0点", () => {
    expect(gradePart(key({ answer: [2] }), [2])).toMatchObject({ earned: 3, max: 3, correct: true, markCorrect: [true] });
    expect(gradePart(key({ answer: [2] }), [1])).toMatchObject({ earned: 0, correct: false });
    expect(gradePart(key({ answer: [2] }), [null])).toMatchObject({ earned: 0, picked: [null] });
    expect(gradePart(key({ answer: [2] }), [])).toMatchObject({ earned: 0, picked: [null] });
  });

  test("部分点：決まった誤答を選んだときだけ、決めた点が入る", () => {
    const k = key({ answer: [3], points: 3, partial: [{ mark: 1, choice: 1, points: 1 }] });
    expect(gradePart(k, [3]).earned).toBe(3);
    expect(gradePart(k, [1])).toMatchObject({ earned: 1, correct: false, markCorrect: [false] });
    expect(gradePart(k, [0]).earned).toBe(0);
  });

  test("解答番号が2つで each なら、1つずつ点が入る", () => {
    const k = key({ answer: [0, 4], points: 2 });
    expect(gradePart(k, [0, 1])).toMatchObject({ earned: 2, max: 4, markCorrect: [true, false] });
  });
});

describe("gradePart：完答（all）", () => {
  test("すべて正しいときだけ points 点。順番が違えば0点", () => {
    const k = key({ answer: [1, 3], scoring: "all", points: 4 });
    expect(gradePart(k, [1, 3])).toMatchObject({ earned: 4, max: 4, correct: true });
    expect(gradePart(k, [1, 2])).toMatchObject({ earned: 0, markCorrect: [true, false] });
    expect(gradePart(k, [3, 1]).earned).toBe(0);
  });
});

describe("gradePart：順不同（unordered）", () => {
  const k = key({ answer: [1, 4], scoring: "unordered", points: 3 });
  test("順番を問わず、当たった数 × points 点", () => {
    expect(gradePart(k, [4, 1])).toMatchObject({ earned: 6, max: 6, correct: true, markCorrect: [true, true] });
    expect(gradePart(k, [1, 0])).toMatchObject({ earned: 3, correct: false, markCorrect: [true, false] });
    expect(gradePart(k, [null, 4]).earned).toBe(3);
  });
  test("同じ番号を2回選んでも、1つ分しか点にならない", () => {
    expect(gradePart(k, [1, 1])).toMatchObject({ earned: 3, markCorrect: [true, false] });
  });
});

/** テスト用の問題（小問2つ：1つめは解答番号1つ、2つめは「2つ選べ」） */
const Q: PublicQuestion = {
  id: "bio-0001",
  exam: "bio",
  subject: "kiso",
  field: 1,
  lec: "1-2",
  style: "short",
  topic: "テスト",
  parts: [
    { no: 1, skill: "knowledge", stem: [{ t: "p", text: "問1" }], choices: { t: "list", items: ["あ", "い", "う", "え"] }, marks: 1 },
    {
      no: 2,
      skill: "calc",
      stem: [{ t: "p", text: "問2" }],
      choices: { t: "table", head: ["ア", "イ"], rows: [["1", "2"], ["3", "4"], ["5", "6"]] },
      marks: 2,
      unordered: true,
    },
  ],
};

describe("parseAnswers：画面から届いた解答を信用しない", () => {
  test("出題した解答番号の、選択肢の範囲の中の整数だけを残す", () => {
    const parsed = parseAnswers(
      {
        "bio-0001:1:1": 3,
        "bio-0001:2:1": 2,
        "bio-0001:2:2": 3, // 選択肢は3つ（0〜2）なので範囲の外
        "bio-0001:3:1": 0, // ない小問
        "bio-9999:1:1": 0, // 出題していない問題
      },
      [Q],
    );
    expect(parsed).toEqual({ "bio-0001:1:1": 3, "bio-0001:2:1": 2 });
  });
  test("形の違う値（文字・小数・負の数・配列・__proto__）は捨てる", () => {
    expect(parseAnswers({ "bio-0001:1:1": "1" }, [Q])).toEqual({});
    expect(parseAnswers({ "bio-0001:1:1": 1.5 }, [Q])).toEqual({});
    expect(parseAnswers({ "bio-0001:1:1": -1 }, [Q])).toEqual({});
    expect(parseAnswers([1, 2], [Q])).toEqual({});
    expect(parseAnswers(null, [Q])).toEqual({});
    expect(parseAnswers(JSON.parse('{"__proto__": {"bio-0001:1:1": 1}}'), [Q])).toEqual({});
  });
});

describe("gradeSet：1回分の採点", () => {
  const keys: PartKey[] = [key({ no: 1, answer: [3] }), key({ no: 2, answer: [0, 2], scoring: "unordered", points: 3 })];
  test("得点・満点・正答率・分野別・問う力別・解答番号の数", () => {
    const r = gradeSet([{ id: Q.id, field: Q.field, parts: Q.parts, keys }], { "bio-0001:1:1": 3, "bio-0001:2:1": 2 });
    expect(r).toMatchObject({ earned: 6, max: 9, rate: 67, correctMarks: 2, totalMarks: 3 });
    expect(r.byField).toEqual([{ key: 1, earned: 6, max: 9, rate: 67 }]);
    expect(r.bySkill).toEqual([
      { key: "knowledge", earned: 3, max: 3, rate: 100 },
      { key: "calc", earned: 3, max: 6, rate: 50 },
    ]);
    expect(r.items[0].parts[1]).toMatchObject({ picked: [2, null], answer: [0, 2] });
  });
  test("正解のない小問があれば、黙って0点にせずエラーにする", () => {
    expect(() => gradeSet([{ id: Q.id, field: Q.field, parts: Q.parts, keys: [keys[0]] }], {})).toThrow(/問2/);
  });
});
