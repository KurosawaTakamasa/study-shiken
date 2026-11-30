/*
  shared/single-stats.ts（マイページの「1問ずつの記録」の集計。2026-11-30）の単体テスト。
  確かめること：
    - 1問ずつ（mode が "single"）の記録だけを数える。模擬試験・練習の記録は入れない
    - 解いた数（のべ）・正解の数・正答率、解いた問題の種類の数と、出してよい問題の総数
    - 間違えた問題は「1問ずつで最後に解いたときに不正解」だった問題だけ。あとで正解すれば消える
    - プールにない問題の記録は、どの数にも入れない
    - 記録がなければ、正答率は null（0% にしない）
*/
import { describe, expect, it } from "vitest";

import type { HistoryRow, QuestionMeta } from "./single-mode";
import { summarizeSingleStats } from "./single-stats";

/** テストに使う問題プール。"gone-0001" はプールにない（廃棄した）問題として使う */
const metas: (QuestionMeta & { theme: string })[] = [
  { id: "alg-0001", category: "algorithm", subCategory: "array", difficulty: 1, theme: "配列の合計" },
  { id: "alg-0002", category: "algorithm", subCategory: "sort", difficulty: 2, theme: "バブルソート" },
  { id: "alg-0003", category: "algorithm", subCategory: "array", difficulty: 3, theme: "二次元配列" },
  { id: "sec-0001", category: "security", subCategory: "crypto", difficulty: 2, theme: "公開鍵暗号" },
];

/** 記録を1行作る。日時は「2026年11月 day 日」 */
let rowNo = 0;
function row(questionId: string, correct: boolean, day: number, mode = "single"): HistoryRow & { mode: string } {
  rowNo += 1;
  return {
    id: `h${rowNo}`,
    questionId,
    correct,
    answeredAt: `2026-11-${String(day).padStart(2, "0")}T03:00:00.000Z`,
    mode,
  };
}

describe("summarizeSingleStats", () => {
  it("記録がなければ、数はすべて0で、正答率は null（0% と出さない）。総数は出す", () => {
    const s = summarizeSingleStats([], metas);
    expect(s).toEqual({
      answered: 0,
      correct: 0,
      rate: null,
      solvedCount: 0,
      poolTotal: 4,
      bySubCategory: [],
      wrong: [],
    });
  });

  it("1問ずつの記録だけを数える（模擬試験・練習の記録は入れない）", () => {
    const s = summarizeSingleStats(
      [row("alg-0001", true, 1), row("alg-0002", false, 2, "mock"), row("sec-0001", false, 3, "practice")],
      metas,
    );
    expect(s.answered).toBe(1);
    expect(s.correct).toBe(1);
    expect(s.rate).toBe(100);
    expect(s.solvedCount).toBe(1);
    expect(s.wrong).toEqual([]);
  });

  it("のべの数・正答率（四捨五入）・解いた問題の種類の数", () => {
    const s = summarizeSingleStats(
      [row("alg-0001", false, 1), row("alg-0001", true, 2), row("alg-0002", true, 3)],
      metas,
    );
    expect(s.answered).toBe(3);
    expect(s.correct).toBe(2);
    expect(s.rate).toBe(67); // 2/3 = 66.6…% → 67%
    expect(s.solvedCount).toBe(2);
    expect(s.poolTotal).toBe(4);
  });

  it("間違えた問題は、最後に解いたときに不正解の問題だけ（あとで正解したら消える）。新しい順", () => {
    const s = summarizeSingleStats(
      [
        row("alg-0001", false, 1),
        row("alg-0001", true, 5), //   あとで正解した → 一覧に出ない
        row("alg-0002", true, 2),
        row("alg-0002", false, 4), //  正解のあとで間違えた → 出る
        row("sec-0001", false, 6),
      ],
      metas,
    );
    expect(s.wrong.map((w) => w.questionId)).toEqual(["sec-0001", "alg-0002"]);
    expect(s.wrong[1]).toEqual({
      questionId: "alg-0002",
      theme: "バブルソート",
      category: "algorithm",
      subCategory: "sort",
      difficulty: 2,
      lastAnsweredAt: "2026-11-04T03:00:00.000Z",
    });
  });

  it("模擬試験であとから正解しても、1問ずつで最後に間違えた問題は一覧に残る（1問ずつの記録だけで決める）", () => {
    const s = summarizeSingleStats([row("alg-0003", false, 1), row("alg-0003", true, 2, "mock")], metas);
    expect(s.wrong.map((w) => w.questionId)).toEqual(["alg-0003"]);
  });

  it("プールにない問題の記録は、どの数にも入れない", () => {
    const s = summarizeSingleStats([row("gone-0001", false, 1), row("alg-0001", true, 2)], metas);
    expect(s.answered).toBe(1);
    expect(s.solvedCount).toBe(1);
    expect(s.wrong).toEqual([]);
  });

  it("細かい分野別の正答率は、1問ずつの記録だけで、苦手な順に並ぶ", () => {
    const s = summarizeSingleStats(
      [
        row("alg-0001", true, 1),
        row("alg-0003", false, 2),
        row("sec-0001", true, 3),
        row("alg-0002", false, 4, "mock"), // 1問ずつではないので数えない
      ],
      metas,
    );
    expect(s.bySubCategory).toEqual([
      { key: "array", total: 2, correct: 1, rate: 0.5 },
      { key: "crypto", total: 1, correct: 1, rate: 1 },
    ]);
  });
});
