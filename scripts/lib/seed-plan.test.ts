/*
  scripts/lib/seed-plan.ts（投入する問題・セットの選び方）の単体テストです。
  いちばん大事なのは「本番に reviewed／published 以外の問題が入らないこと」（CLAUDE.md のルール6）。
*/
import { describe, expect, it } from "vitest";

import type { QuestionBody, QuestionKey, QuestionStatus, SubCategory } from "../../shared/types/question";

import type { BuiltSet } from "../../shared/set-builder";

import { planSeed, rejectReason, targetMismatch } from "./seed-plan";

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

const set = (id: string, questionIds: string[], isFree = false): BuiltSet => ({
  id,
  mode: "mock",
  number: Number(id.slice(-2)),
  title: id,
  minutes: 100,
  questionIds,
  isFree,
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

describe("rejectReason（dev）", () => {
  it("dev には、sandbox と同じく、廃棄以外を入れる（verified・未分類も入る）", () => {
    expect(rejectReason(body("alg-0001", "verified", "unclassified"), "dev")).toBeNull();
    expect(rejectReason(body("alg-0001", "discarded"), "dev")).not.toBeNull();
  });
});

describe("targetMismatch（投入先の取り違えを止める）", () => {
  it("合っている組合せは通す", () => {
    expect(targetMismatch("sandbox", "sandbox", "kurosawa")).toBeNull();
    expect(targetMismatch("dev", "branch", "dev")).toBeNull();
    expect(targetMismatch("production", "branch", "main")).toBeNull();
  });

  it("dev のつもりで本番（main）のファイルを指定したら止める", () => {
    expect(targetMismatch("dev", "branch", "main")).toMatch(/本番/);
  });

  it("本番のつもりで dev のファイルを指定したら止める", () => {
    expect(targetMismatch("production", "branch", "dev")).toMatch(/dev/);
  });

  it("sandbox とブランチの取り違え、ブランチ名がない古いファイルも止める", () => {
    expect(targetMismatch("sandbox", "branch", "dev")).not.toBeNull();
    expect(targetMismatch("production", "sandbox", "kurosawa")).not.toBeNull();
    expect(targetMismatch("dev", "branch", undefined)).not.toBeNull();
  });
});

describe("planSeed", () => {
  const bodies = [body("alg-0001", "reviewed"), body("alg-0002", "verified")];
  const keys = [key("alg-0001"), key("alg-0002")];

  it("本番：投入しない問題を含むセットがあれば、エラーにする（投入を止める）", () => {
    const plan = planSeed(bodies, keys, [set("mock-01", ["alg-0001", "alg-0002"])], "production");
    expect(plan.questions.map((q) => q.id)).toEqual(["alg-0001"]);
    expect(plan.skipped.map((s) => s.id)).toEqual(["alg-0002"]);
    expect(plan.errors).toHaveLength(1);
    expect(plan.examSets).toHaveLength(0);
  });

  it("sandbox：全問とセットを入れる。セットの中身（無料の印・番号）は sets.json のまま", () => {
    const sets = [set("mock-01", ["alg-0001"], true), set("mock-02", ["alg-0002"])];
    const plan = planSeed(bodies, keys, sets, "sandbox");
    expect(plan.errors).toEqual([]);
    expect(plan.examSets).toEqual(sets);
  });

  it("正解・解説のファイルがない問題は、エラーにする", () => {
    const plan = planSeed(bodies, [key("alg-0001")], [], "sandbox");
    expect(plan.errors).toEqual(["alg-0002：正解・解説のファイルがありません"]);
  });
});
