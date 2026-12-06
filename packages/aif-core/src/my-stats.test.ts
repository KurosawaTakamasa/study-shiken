/* マイページの集計（my-stats.ts）の単体テスト */
import { describe, expect, it } from "vitest";

import { summarizeMyStats, summarizeSingleStats, type AttemptRecord } from "./my-stats";
import type { HistoryRow } from "./single";

const base = { mode: "mock" as const, durationSec: 100, correctCount: 0, total: 0 };

describe("マイページの集計（summarizeMyStats）", () => {
  const attempts: AttemptRecord[] = [
    { ...base, id: "a1", setId: "aif-mock-01", rate: 40, submittedAt: "2026-11-28T00:00:00.000Z", byDomain: [{ domain: 1, correct: 2, total: 5 }, { domain: 3, correct: 4, total: 5 }] },
    { ...base, id: "a2", setId: "aif-mock-01", rate: 70, submittedAt: "2026-11-29T00:00:00.000Z", byDomain: [{ domain: 1, correct: 3, total: 5 }] },
  ];

  it("履歴は新しい順で、分野別の成績は入れない", () => {
    const s = summarizeMyStats(attempts);
    expect(s.attemptCount).toBe(2);
    expect(s.history.map((h) => h.id)).toEqual(["a2", "a1"]);
    expect("byDomain" in s.history[0]).toBe(false);
  });

  it("分野別の正答率はすべての受験の合計。いちばん低い分野が苦手な分野", () => {
    const s = summarizeMyStats(attempts);
    expect(s.byDomain).toEqual([
      { domain: 1, correct: 5, total: 10, rate: 50 },
      { domain: 3, correct: 4, total: 5, rate: 80 },
    ]);
    expect(s.weakestDomain).toBe(1);
  });

  it("全部の分野が全問正解なら、いちばん苦手な分野はない（2026-12-06 の不具合）", () => {
    const perfect = attempts.map((a) => ({ ...a, byDomain: (a.byDomain ?? []).map((d) => ({ ...d, correct: d.total })) }));
    expect(summarizeMyStats(perfect).weakestDomain).toBeNull();
  });

  it("回ごとの最高の正答率", () => {
    expect(summarizeMyStats(attempts).bestRateBySet).toEqual({ "aif-mock-01": 70 });
  });

  it("まだ受けていなければ空", () => {
    expect(summarizeMyStats([])).toEqual({ attemptCount: 0, history: [], byDomain: [], weakestDomain: null, bestRateBySet: {} });
  });
});

describe("1問ずつの記録（summarizeSingleStats。2026-11-30）", () => {
  const pool = [
    { id: "q1", domain: 1 as const, topic: "AI の用語" },
    { id: "q2", domain: 2 as const, topic: "生成 AI の基礎" },
    { id: "q3", domain: 2 as const, topic: "トークン" },
    { id: "q4", domain: 3 as const, topic: "RAG" },
  ];
  /** 記録を1行作る。日時は「2026年11月 day 日」 */
  const row = (questionId: string, correct: boolean, day: number, mode = "single"): HistoryRow => ({
    questionId,
    correct,
    answeredAt: `2026-11-${String(day).padStart(2, "0")}T00:00:00.000Z`,
    mode,
  });

  it("記録がなければ数は0で、正答率は null（0% と出さない）。総数は出す", () => {
    expect(summarizeSingleStats([], pool)).toEqual({
      answered: 0,
      correct: 0,
      rate: null,
      solvedCount: 0,
      poolTotal: 4,
      byDomain: [],
      weakestDomain: null,
      wrong: [],
    });
  });

  it("1問ずつの記録だけを数える（模擬試験・練習の記録・同梱にない問題は入れない）", () => {
    const s = summarizeSingleStats(
      [row("q1", true, 1), row("q2", false, 2, "mock"), row("q3", false, 3, "practice"), row("gone", false, 4)],
      pool,
    );
    expect(s.answered).toBe(1);
    expect(s.correct).toBe(1);
    expect(s.rate).toBe(100);
    expect(s.solvedCount).toBe(1);
    expect(s.wrong).toEqual([]);
  });

  it("のべの数・正答率・解いた問題の種類の数・分野別・いちばん苦手な分野", () => {
    const s = summarizeSingleStats(
      [row("q1", false, 1), row("q1", true, 2), row("q2", false, 3), row("q4", true, 4)],
      pool,
    );
    expect(s.answered).toBe(4);
    expect(s.correct).toBe(2);
    expect(s.rate).toBe(50);
    expect(s.solvedCount).toBe(3);
    expect(s.byDomain).toEqual([
      { domain: 1, correct: 1, total: 2, rate: 50 },
      { domain: 2, correct: 0, total: 1, rate: 0 },
      { domain: 3, correct: 1, total: 1, rate: 100 },
    ]);
    expect(s.weakestDomain).toBe(2);
  });

  it("間違えた問題は、最後に解いたときに不正解の問題だけ（あとで正解したら消える）。新しい順", () => {
    const s = summarizeSingleStats(
      [row("q1", false, 1), row("q1", true, 5), row("q2", true, 2), row("q2", false, 4), row("q3", false, 6)],
      pool,
    );
    expect(s.wrong).toEqual([
      { questionId: "q3", domain: 2, topic: "トークン", lastAnsweredAt: "2026-11-06T00:00:00.000Z" },
      { questionId: "q2", domain: 2, topic: "生成 AI の基礎", lastAnsweredAt: "2026-11-04T00:00:00.000Z" },
    ]);
  });
});
