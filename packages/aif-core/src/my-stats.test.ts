/* マイページの集計（my-stats.ts）の単体テスト */
import { describe, expect, it } from "vitest";

import { summarizeMyStats, type AttemptRecord } from "./my-stats";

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

  it("回ごとの最高の正答率", () => {
    expect(summarizeMyStats(attempts).bestRateBySet).toEqual({ "aif-mock-01": 70 });
  });

  it("まだ受けていなければ空", () => {
    expect(summarizeMyStats([])).toEqual({ attemptCount: 0, history: [], byDomain: [], weakestDomain: null, bestRateBySet: {} });
  });
});
