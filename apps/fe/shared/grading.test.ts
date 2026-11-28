/*
  shared/grading.ts（採点と得点の計算）の単体テスト。
*/
import { describe, expect, it } from "vitest";

import { grade, type GradingItem } from "./grading";
import type { Choice } from "./types/question";

/** 見本の問題を n 問作る。最後の4問をセキュリティにする（模擬試験の 16＋4 と同じ形） */
function items(n: number): GradingItem[] {
  return Array.from({ length: n }, (_, i) => ({
    questionId: `q${i + 1}`,
    category: i >= n - 4 ? ("security" as const) : ("algorithm" as const),
    subCategory: i >= n - 4 ? ("auth" as const) : ("array" as const),
    answer: "ア" as Choice,
  }));
}

/** 最初の k 問だけ正解（ア）、残りは不正解（イ）の解答を作る */
function answers(n: number, k: number): (Choice | null)[] {
  return Array.from({ length: n }, (_, i) => (i < k ? "ア" : "イ"));
}

describe("grade（模擬試験）", () => {
  it("1問50点で1000点満点。600点ちょうどで合格ライン到達", () => {
    const r = grade(items(20), answers(20, 12), "mock");
    expect(r.correctCount).toBe(12);
    expect(r.score).toBe(600);
    expect(r.passed).toBe(true);
    expect(r.pointsToPass).toBe(0);
  });

  it("合格ラインに届かないときは、あと何点かを返す", () => {
    const r = grade(items(20), answers(20, 11), "mock");
    expect(r.score).toBe(550);
    expect(r.passed).toBe(false);
    expect(r.pointsToPass).toBe(50);
  });

  it("全問正解で1000点、全問不正解で0点", () => {
    expect(grade(items(20), answers(20, 20), "mock").score).toBe(1000);
    expect(grade(items(20), answers(20, 0), "mock").score).toBe(0);
  });

  it("未解答（null）は不正解として数える", () => {
    const a: (Choice | null)[] = answers(20, 20);
    a[0] = null;
    const r = grade(items(20), a, "mock");
    expect(r.correctCount).toBe(19);
    expect(r.questions[0]).toMatchObject({ no: 1, chosen: null, correct: false });
  });

  it("分野別の正解数と正答率を数える", () => {
    // 最初の17問が正解 → アルゴリズム 16/16、セキュリティ 1/4
    const r = grade(items(20), answers(20, 17), "mock");
    expect(r.byCategory).toEqual([
      { key: "algorithm", total: 16, correct: 16, rate: 1 },
      { key: "security", total: 4, correct: 1, rate: 0.25 },
    ]);
  });
});

describe("grade（練習）", () => {
  it("点数にせず、正解数だけを返す", () => {
    const r = grade(items(5), answers(5, 3), "practice");
    expect(r.correctCount).toBe(3);
    expect(r.total).toBe(5);
    expect(r.score).toBeNull();
    expect(r.passed).toBeNull();
  });
});

describe("grade（誤った呼び出し）", () => {
  it("問題数と解答の数が違えばエラーにする", () => {
    expect(() => grade(items(5), answers(4, 4), "practice")).toThrow();
  });
});
