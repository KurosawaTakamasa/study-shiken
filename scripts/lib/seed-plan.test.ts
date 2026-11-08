/*
  scripts/lib/seed-plan.ts（投入する問題・セットの選び方）の単体テストです。
  いちばん大事なのは「本番に reviewed／published 以外の問題が入らないこと」（CLAUDE.md のルール6）。
*/
import { describe, expect, it } from "vitest";

import type { QuestionBody, QuestionKey, QuestionStatus, SubCategory } from "../../shared/types/question";

import { planSeed, rejectReason, type LegacySet } from "./seed-plan";

/** テスト用の問題本文を作る */
function body(id: string, status: QuestionStatus, subCategory: SubCategory = "array"): QuestionBody {
  return {
    id,
    source: "legacy",
    category: "algorithm",
    subCategory,
    difficulty: 1,
    theme: "テスト",
    blocks: [],
    optionCount: 4,
    status,
  };
}

/** テスト用の正解・解説を作る */
function key(id: string): QuestionKey {
  return { id, answer: "ア", aim: "ねらい", expl: [], choiceNotes: [] };
}

const set = (id: string, questionIds: string[]): LegacySet => ({
  id,
  group: "full",
  title: id,
  minutes: 100,
  questionIds,
});

describe("rejectReason", () => {
  it("本番には reviewed・published だけ入れる", () => {
    expect(rejectReason(body("alg-0001", "reviewed"), "production")).toBeNull();
    expect(rejectReason(body("alg-0001", "published"), "production")).toBeNull();
    expect(rejectReason(body("alg-0001", "verified"), "production")).not.toBeNull();
    expect(rejectReason(body("alg-0001", "draft"), "production")).not.toBeNull();
  });

  it("本番には、未分類の問題を入れない", () => {
    expect(rejectReason(body("alg-0001", "reviewed", "unclassified"), "production")).not.toBeNull();
  });

  it("sandbox には、廃棄以外はすべて入れる", () => {
    expect(rejectReason(body("alg-0001", "verified", "unclassified"), "sandbox")).toBeNull();
    expect(rejectReason(body("alg-0001", "draft"), "sandbox")).toBeNull();
    expect(rejectReason(body("alg-0001", "discarded"), "sandbox")).not.toBeNull();
  });
});

describe("planSeed", () => {
  const bodies = [body("alg-0001", "reviewed"), body("alg-0002", "verified")];
  const keys = [key("alg-0001"), key("alg-0002")];

  it("本番：投入しない問題を含むセットがあれば、エラーにする（投入を止める）", () => {
    const plan = planSeed(bodies, keys, [set("full-01", ["alg-0001", "alg-0002"])], "production");
    expect(plan.questions.map((q) => q.id)).toEqual(["alg-0001"]);
    expect(plan.skipped.map((s) => s.id)).toEqual(["alg-0002"]);
    expect(plan.errors).toHaveLength(1);
    expect(plan.examSets).toHaveLength(0);
  });

  it("sandbox：全問とセットを入れる。無料セットの印と第○回の番号を付ける", () => {
    const plan = planSeed(bodies, keys, [set("full-01", ["alg-0001"]), set("full-02", ["alg-0002"])], "sandbox");
    expect(plan.errors).toEqual([]);
    expect(plan.examSets.map((s) => [s.id, s.number, s.isFree, s.mode])).toEqual([
      ["full-01", 1, true, "mock"],
      ["full-02", 2, false, "mock"],
    ]);
  });

  it("正解・解説のファイルがない問題は、エラーにする", () => {
    const plan = planSeed(bodies, [key("alg-0001")], [], "sandbox");
    expect(plan.errors).toEqual(["alg-0002：正解・解説のファイルがありません"]);
  });
});
