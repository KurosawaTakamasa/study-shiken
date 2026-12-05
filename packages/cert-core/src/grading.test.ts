/*
  採点（grading.ts）・解説の部品（explanation.ts）・コードのかたまり（types.ts の checkCode）の単体テスト。
*/
import { describe, expect, it } from "vitest";

import { CLF, SAA, SC } from "./exam-spec";
import { checkExpl, explBlocksOf, explPlainText } from "./explanation";
import { chosenText, gradeSet, isCorrect, isPassing, parseAnswerMap, sanitizeSelection, summarize } from "./grading";
import { checkCode, CODE_MAX_LINES } from "./types";

describe("正誤（isCorrect）", () => {
  it("択一：選んだ1つが正解なら正解", () => {
    expect(isCorrect(["B"], ["B"])).toBe(true);
    expect(isCorrect(["A"], ["B"])).toBe(false);
    expect(isCorrect([], ["B"])).toBe(false);
  });

  it("複数選択：組がちょうど同じときだけ正解（順番は問わない・部分点なし）", () => {
    expect(isCorrect(["C", "A"], ["A", "C"])).toBe(true);
    expect(isCorrect(["A"], ["A", "C"])).toBe(false);
    expect(isCorrect(["A", "C", "D"], ["A", "C"])).toBe(false);
    expect(isCorrect(["A", "A"], ["A", "C"])).toBe(false);
  });
});

describe("届いた解答の確かめ", () => {
  it("記号以外・選択肢の外・重なりは、未解答（空）にする", () => {
    expect(sanitizeSelection(["A"], 4)).toEqual(["A"]);
    expect(sanitizeSelection(["E"], 4)).toEqual([]);
    expect(sanitizeSelection(["E", "B"], 5)).toEqual(["E", "B"]);
    expect(sanitizeSelection(["A", "A"], 4)).toEqual([]);
    expect(sanitizeSelection("A", 4)).toEqual([]);
    expect(sanitizeSelection(["A", "B", "C", "D", "A"], 4)).toEqual([]);
  });

  it("parseAnswerMap：出題した問題の分だけ。JSON の文字列も読む", () => {
    const qs = [
      { id: "clf-0001", choiceCount: 4 },
      { id: "clf-0002", choiceCount: 5 },
    ];
    expect(parseAnswerMap({ "clf-0001": ["A"], "clf-0002": ["B", "E"], "clf-0099": ["A"] }, qs)).toEqual({
      "clf-0001": ["A"],
      "clf-0002": ["B", "E"],
    });
    expect(parseAnswerMap(JSON.stringify({ "clf-0001": ["D"] }), qs)).toEqual({ "clf-0001": ["D"] });
    expect(parseAnswerMap("{読めない", qs)).toEqual({});
    // もとから見える項目（toString など）は、自分の項目ではないので読まない
    expect(parseAnswerMap({}, [{ id: "toString", choiceCount: 4 }])).toEqual({});
    expect(parseAnswerMap(null, qs)).toEqual({});
  });

  it("chosenText：並びをそろえた文字にする", () => {
    expect(chosenText(["C", "A"])).toBe("A,C");
    expect(chosenText([])).toBeNull();
    // SC の記号（ア〜エ）も、文字の順にそろう
    expect(chosenText(["エ", "イ"])).toBe("イ,エ");
  });

  it("SC（記号 ア〜エ）：試験の記号だけを受け付け、AWS の記号・選択肢の外は捨てる", () => {
    expect(sanitizeSelection(["ウ"], 4, SC.labels)).toEqual(["ウ"]);
    expect(sanitizeSelection(["A"], 4, SC.labels)).toEqual([]);
    expect(sanitizeSelection(["オ"], 4, SC.labels)).toEqual([]);
    // 記号を省いた（AWS の）呼び方では、ア〜エ は選択肢の外になる（試験の記号を必ず渡すこと）
    expect(sanitizeSelection(["ア"], 4)).toEqual([]);
    const qs = [{ id: "sc-a2-0001", choiceCount: 4 }];
    expect(parseAnswerMap({ "sc-a2-0001": ["エ"] }, qs, SC.labels)).toEqual({ "sc-a2-0001": ["エ"] });
    expect(parseAnswerMap({ "sc-a2-0001": ["D"] }, qs, SC.labels)).toEqual({});
  });

  it("SC：ア〜エ の答えで採点できる（正解は ウ）", () => {
    const r = gradeSet(SC, [{ id: "sc-a2-0001", domain: 1, answer: ["ウ"], explanation: "解説" }], { "sc-a2-0001": ["ウ"] });
    expect(r.correct).toBe(1);
    expect(r.items[0]).toMatchObject({ correct: true, selected: ["ウ"], answer: ["ウ"] });
    expect(r.passed).toBe(true);
  });
});

describe("集計と合格の目安", () => {
  it("分野別の正答率は、その試験の分野の順（問題のない分野は出さない）", () => {
    const s = summarize(SAA, [
      { domain: 4, correct: true },
      { domain: 1, correct: false },
      { domain: 1, correct: true },
    ]);
    expect(s).toMatchObject({ correct: 2, total: 3, rate: 67 });
    expect(s.byDomain.map((d) => d.domain)).toEqual([1, 4]);
    expect(s.byDomain[0]).toEqual({ domain: 1, correct: 1, total: 2, rate: 50 });
  });

  it("合格の目安：CLF は 70% 以上、SAA は 72% 以上", () => {
    expect(isPassing(CLF, 70)).toBe(true);
    expect(isPassing(CLF, 69)).toBe(false);
    expect(isPassing(SAA, 71)).toBe(false);
    expect(isPassing(SAA, 72)).toBe(true);
    // 65問中46問（71%）は、CLF では届き、SAA では届かない
    const results = Array.from({ length: 65 }, (_, i) => ({ domain: 1, correct: i < 46 }));
    expect(summarize(CLF, results)).toMatchObject({ rate: 71, passed: true });
    expect(summarize(SAA, results)).toMatchObject({ rate: 71, passed: false });
  });

  it("問題が0なら正答率 0", () => {
    expect(summarize(CLF, [])).toMatchObject({ correct: 0, total: 0, rate: 0, passed: false, byDomain: [] });
  });
});

describe("1回分の採点（gradeSet）", () => {
  const questions = [
    { id: "saa-0001", domain: 1, answer: ["A" as const], explanation: "理由1", choiceNotes: [["B", "違う"]] as [("B"), string][] },
    {
      id: "saa-0002",
      domain: 2,
      answer: ["B" as const, "D" as const],
      explanation: "理由2",
      expl: [{ t: "code" as const, lang: "json" as const, text: '{"Effect":"Deny"}' }],
      choiceNotes: [["A", "違う"]] as [("A"), string][],
    },
  ];

  it("正誤・正解・解説を返す。expl がある問題は choiceNotes を別に返さない", () => {
    const g = gradeSet(SAA, questions, { "saa-0001": ["A"], "saa-0002": ["D", "B"] });
    expect(g).toMatchObject({ correct: 2, total: 2, rate: 100, passed: true });
    expect(g.items[0]).toMatchObject({ correct: true, choiceNotes: [["B", "違う"]], expl: [{ t: "p", text: "理由1" }] });
    expect(g.items[1].choiceNotes).toEqual([]);
    expect(g.items[1].expl[0]).toMatchObject({ t: "code" });
  });

  it("未解答は不正解", () => {
    const g = gradeSet(SAA, questions, {});
    expect(g.items.map((i) => i.correct)).toEqual([false, false]);
    expect(g.items[0].selected).toEqual([]);
  });
});

describe("コードのかたまり（checkCode）", () => {
  it("正しい形なら問題なし", () => {
    expect(checkCode({ lang: "json", text: '{"Version":"2012-10-17"}', caption: "バケットポリシー" })).toEqual([]);
    expect(checkCode({ lang: "yaml", text: "Resources:\n  Bucket:\n    Type: AWS::S3::Bucket" })).toEqual([]);
  });

  it("読めない JSON・知らない言語・空・長すぎ・余計な項目を見つける", () => {
    expect(checkCode({ lang: "json", text: "{ 'a': 1 }" })).toContain("code：JSON として読めません");
    expect(checkCode({ lang: "html", text: "<b>x</b>" }).join()).toContain("lang は");
    expect(checkCode({ lang: "text", text: "  " })).toContain("code：text が空です");
    expect(checkCode({ lang: "text", text: Array(CODE_MAX_LINES + 1).fill("x").join("\n") }).join()).toContain("行あります");
    expect(checkCode({ lang: "text", text: "x", html: "<b>" }).join()).toContain("使えない項目 html");
    expect(checkCode("x")).toHaveLength(1);
  });
});

describe("解説の部品（AWS AI の部品 ＋ code）", () => {
  it("AWS AI の部品と code を混ぜて書ける", () => {
    expect(
      checkExpl([
        { t: "p", text: "理由" },
        { t: "code", lang: "json", text: "{}", caption: "ポリシー" },
        { t: "table", head: ["a", "b"], rows: [["1", "2"]] },
      ]),
    ).toEqual([]);
  });

  it("エラーの番号が、もとの並びの番号と合う", () => {
    const errors = checkExpl([
      { t: "code", lang: "json", text: "{" },
      { t: "p", text: "" },
      { t: "unknown" },
    ]);
    expect(errors).toContain("expl[0]（code）：JSON として読めません");
    expect(errors.some((e) => e.startsWith("expl[1]（p）"))).toBe(true);
    expect(errors.some((e) => e.startsWith("expl[2]（unknown）"))).toBe(true);
    expect(checkExpl([])).toHaveLength(1);
  });

  it("explBlocksOf と explPlainText", () => {
    expect(explBlocksOf({ explanation: "文" })).toEqual([{ t: "p", text: "文" }]);
    expect(
      explPlainText([
        { t: "p", text: "**太字**です" },
        { t: "code", lang: "text", text: "10.0.0.0/16", caption: "CIDR" },
      ]),
    ).toBe("太字です\nCIDR\n10.0.0.0/16");
  });
});
