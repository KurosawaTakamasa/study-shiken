/*
  マイページの「次にやること」（nextActions）のテスト。
  成績に合わせて、解き直し・苦手な分野・次の模擬試験のボタンが、大事な順に並ぶことを確かめます。
*/
import { describe, expect, it } from "vitest";

import type { WrongQuestion } from "../../../shared/my-stats";
import type { AttemptRow, MyStats } from "../../../shared/types/mypage";
import { nextActions } from "./NextActions";

const MOCKS = [
  { id: "mock-01", title: "模擬試験 第1回" },
  { id: "mock-02", title: "模擬試験 第2回" },
  { id: "mock-03", title: "模擬試験 第3回" },
];

/** 受験1回分（setId だけ変えて使う） */
function attempt(setId: string): AttemptRow {
  return {
    attemptId: `a-${setId}`,
    setId,
    title: setId,
    mode: setId.startsWith("mock") ? "mock" : "practice",
    correctCount: 1,
    total: 5,
    score: null,
    durationSec: 60,
    submittedAt: "2026-11-27T00:00:00.000Z",
  };
}

/** 間違えた問題1問分 */
function wrong(questionId: string, overcome: boolean): WrongQuestion {
  return {
    questionId,
    theme: "テーマ",
    category: "algorithm",
    subCategory: "array",
    difficulty: 1,
    wrongCount: 1,
    lastWrongAt: "2026-11-27T00:00:00.000Z",
    overcome,
  };
}

/** 空の成績に、上書きしたい項目だけを足す */
function stats(over: Partial<MyStats>): MyStats {
  // single（1問ずつの記録。2026-11-30）は「次にやること」では使わないので、空の記録を入れておく
  const single = { answered: 0, correct: 0, rate: null, solvedCount: 0, poolTotal: 0, bySubCategory: [], wrong: [] };
  return { attempts: [], mockTrend: [], bySubCategory: [], byDifficulty: [], wrong: [], answeredCount: 0, single, ...over };
}

describe("nextActions", () => {
  it("まだ1回も解いていなければ、何も出さない（概要の欄に「模擬試験を受ける」がある）", () => {
    expect(nextActions(stats({}), MOCKS)).toEqual([]);
  });

  it("解き直し → 苦手な分野 → 次の模擬試験 の順に並ぶ", () => {
    const actions = nextActions(
      stats({
        attempts: [attempt("mock-01"), attempt("practice-01")],
        wrong: [wrong("q1", false), wrong("q2", false), wrong("q3", true)],
        // 苦手な順。recursion は5問未満なので「苦手」の印は付かず、次の array を勧める
        bySubCategory: [
          { key: "recursion", total: 2, correct: 0, rate: 0 },
          { key: "array", total: 10, correct: 3, rate: 0.3 },
        ],
      }),
      MOCKS,
    );
    expect(actions.map((a) => a.label)).toEqual([
      "間違えた2問を解き直す", // 克服済みの q3 は数えない
      "苦手な「配列」を1問ずつ解く",
      "模擬試験 第2回を解く",
    ]);
    expect(actions.map((a) => a.href)).toEqual(["/single?tab=retry", "/single?sub=array", "/sets/mock-02"]);
  });

  it("全部克服済み・苦手なし・模擬試験は全部受けた、なら何も出さない", () => {
    const actions = nextActions(
      stats({
        attempts: MOCKS.map((m) => attempt(m.id)),
        wrong: [wrong("q1", true)],
        bySubCategory: [{ key: "array", total: 10, correct: 8, rate: 0.8 }],
      }),
      MOCKS,
    );
    expect(actions).toEqual([]);
  });
});
