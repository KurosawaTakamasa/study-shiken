/*
  AWS AI プラクティショナーのアプリの、純粋な関数の単体テスト。
  出してよい問題の判定・分野の割り振り・問題の選び方・採点・残り時間を確かめます。
*/
import { describe, expect, it } from "vitest";

import { parseDomain } from "./domains";
import { domainCounts, MOCK_TOTAL, overlapMap, pickQuestions, shuffle } from "./exam-plan";
import { isCorrect, sanitizeSelection, summarize } from "./grading";
import { allowDraftFromEnv, isUsable } from "./question-status";
import { formatClock, remainingSeconds } from "./timer";
import type { DomainId } from "./types";

/** いつも同じ数の並びを返す乱数（テストで結果を決まったものにするため） */
function fixedRng(values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

describe("出してよい問題（question-status）", () => {
  it("reviewed と published はいつでも出せる", () => {
    expect(isUsable("reviewed", false)).toBe(true);
    expect(isUsable("published", false)).toBe(true);
  });

  it("draft は AIF_ALLOW_DRAFT=1 のときだけ出せる", () => {
    expect(isUsable("draft", false)).toBe(false);
    expect(isUsable("draft", true)).toBe(true);
  });

  it("AIF_ALLOW_DRAFT は \"1\" のときだけ有効（\"true\" や空は無効）", () => {
    expect(allowDraftFromEnv({ AIF_ALLOW_DRAFT: "1" })).toBe(true);
    expect(allowDraftFromEnv({ AIF_ALLOW_DRAFT: "true" })).toBe(false);
    expect(allowDraftFromEnv({ AIF_ALLOW_DRAFT: "" })).toBe(false);
    expect(allowDraftFromEnv({})).toBe(false);
  });
});

describe("分野の割り振り（domainCounts）", () => {
  it("65問は配点どおり 13・16・18・9・9 で、合計が65", () => {
    const c = domainCounts(MOCK_TOTAL);
    expect(c).toEqual({ 1: 13, 2: 16, 3: 18, 4: 9, 5: 9 });
    expect(Object.values(c).reduce((s, n) => s + n, 0)).toBe(65);
  });

  it("どんな数でも合計がそろう", () => {
    for (const total of [1, 7, 20, 50, 100]) {
      expect(Object.values(domainCounts(total)).reduce((s, n) => s + n, 0)).toBe(total);
    }
  });
});

describe("問題の選び方（pickQuestions・shuffle）", () => {
  const pool = [1, 1, 1, 2, 2, 3].map((d, i) => ({ id: `q${i}`, domain: d as DomainId }));

  it("分野ごとの数だけ、重ならずに選ぶ", () => {
    const ids = pickQuestions(pool, { 1: 2, 2: 1 }, fixedRng([0.1, 0.7, 0.4]));
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
    expect(ids!.filter((id) => ["q0", "q1", "q2"].includes(id))).toHaveLength(2);
  });

  it("よく似た問題は、同じ回に一緒に入れない（ほかに候補があるとき）", () => {
    // q0 と q1 は似ている。分野1から2問選ぶとき、q0・q1 が両方入らないこと（候補 q2 がある）
    const overlaps = overlapMap([{ id: "q0", overlapWith: ["q1"] }]);
    for (const seq of [[0.1, 0.2], [0.9, 0.5], [0.4, 0.8], [0.0, 0.0]]) {
      const ids = pickQuestions(pool, { 1: 2 }, fixedRng(seq), overlaps)!;
      expect(ids).toHaveLength(2);
      expect(ids.includes("q0") && ids.includes("q1")).toBe(false);
    }
  });

  it("似た問題を避けると足りないときは、似た問題でうめる（「準備中」にしない）", () => {
    const overlaps = overlapMap([{ id: "q3", overlapWith: ["q4"] }]);
    expect(pickQuestions(pool, { 2: 2 }, Math.random, overlaps)!.sort()).toEqual(["q3", "q4"]);
  });

  it("overlapMap は両方向に引ける", () => {
    const m = overlapMap([{ id: "a", overlapWith: ["b"] }]);
    expect(m.get("b")?.has("a")).toBe(true);
  });

  it("どれかの分野が足りなければ null（「準備中」と出す）", () => {
    expect(pickQuestions(pool, { 3: 2 }, Math.random)).toBeNull();
  });

  it("shuffle は元の配列を変えず、同じ中身を返す", () => {
    const a = [1, 2, 3, 4];
    const b = shuffle(a, fixedRng([0.9, 0.1, 0.5]));
    expect(a).toEqual([1, 2, 3, 4]);
    expect([...b].sort()).toEqual([1, 2, 3, 4]);
  });
});

describe("採点（grading）", () => {
  it("単一選択：同じ1つなら正解", () => {
    expect(isCorrect(["B"], ["B"])).toBe(true);
    expect(isCorrect(["A"], ["B"])).toBe(false);
    expect(isCorrect([], ["B"])).toBe(false);
  });

  it("複数選択：組がちょうど同じときだけ正解（順番は問わない・部分点なし）", () => {
    expect(isCorrect(["E", "B"], ["B", "E"])).toBe(true);
    expect(isCorrect(["B"], ["B", "E"])).toBe(false);
    expect(isCorrect(["B", "E", "A"], ["B", "E"])).toBe(false);
    expect(isCorrect(["B", "B"], ["B", "E"])).toBe(false);
  });

  it("届いた解答は、選択肢の数を超える記号・重なり・形の違いを落とす", () => {
    expect(sanitizeSelection(["A", "C"], 4)).toEqual(["A", "C"]);
    expect(sanitizeSelection(["E"], 4)).toEqual([]); // 4択に E はない
    expect(sanitizeSelection(["A", "A"], 4)).toEqual([]);
    expect(sanitizeSelection("A", 4)).toEqual([]);
    expect(sanitizeSelection([1, "B"], 4)).toEqual(["B"]);
  });

  it("全体と分野別の正答率", () => {
    const s = summarize([
      { domain: 1, correct: true },
      { domain: 1, correct: false },
      { domain: 3, correct: true },
    ]);
    expect(s).toEqual({
      correct: 2,
      total: 3,
      rate: 67,
      byDomain: [
        { domain: 1, correct: 1, total: 2, rate: 50 },
        { domain: 3, correct: 1, total: 1, rate: 100 },
      ],
    });
  });
});

describe("分野の番号と残り時間", () => {
  it("分野の番号は 1〜5 だけ", () => {
    expect(parseDomain("3")).toBe(3);
    expect(parseDomain("6")).toBeNull();
    expect(parseDomain("abc")).toBeNull();
  });

  it("残り時間は切り上げで、0 より小さくならない", () => {
    expect(remainingSeconds(10_500, 0)).toBe(11);
    expect(remainingSeconds(0, 5_000)).toBe(0);
    expect(formatClock(5405)).toBe("90:05");
    expect(formatClock(59)).toBe("0:59");
  });
});
