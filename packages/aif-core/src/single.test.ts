/* 1問ずつのモードの出す順番（single.ts）の単体テスト */
import { describe, expect, it } from "vitest";

import { lastResults, pickSingle } from "./single";

const pool = [
  { id: "q1", domain: 1 as const },
  { id: "q2", domain: 1 as const },
  { id: "q3", domain: 1 as const },
  { id: "q4", domain: 1 as const },
  { id: "q5", domain: 2 as const },
];

describe("1問ずつのモード（pickSingle・lastResults）", () => {
  const history = [
    { questionId: "q1", correct: false, answeredAt: "2026-11-01T00:00:00Z" },
    { questionId: "q1", correct: true, answeredAt: "2026-11-02T00:00:00Z" }, // 最後は正解
    { questionId: "q2", correct: true, answeredAt: "2026-11-03T00:00:00Z" },
    { questionId: "q2", correct: false, answeredAt: "2026-11-04T00:00:00Z" }, // 最後はまちがい
    { questionId: "q3", correct: true, answeredAt: "2026-10-01T00:00:00Z" }, // 古く正解
  ];

  it("最後に解いたときの記録だけを使う", () => {
    expect(lastResults(history).get("q1")).toEqual({ correct: true, answeredAt: "2026-11-02T00:00:00Z" });
    expect(lastResults(history).get("q2")?.correct).toBe(false);
  });

  it("まだ解いていない → 前に間違えた → 前に正解した（古い順）の順", () => {
    const r = pickSingle(pool, history, 1);
    expect(r.ids).toEqual(["q4", "q2", "q3", "q1"]);
    expect(r.counts).toEqual({ total: 4, unanswered: 1, wrong: 1, correct: 2 });
  });

  it("分野で絞らないときは全部の分野、数は limit まで", () => {
    expect(pickSingle(pool, [], null, 3).ids).toEqual(["q1", "q2", "q3"]);
    expect(pickSingle(pool, [], null).counts.total).toBe(5);
  });
});
