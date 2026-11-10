/*
  scripts/lib/batch.ts（バッチのレビュー）の単体テスト。
*/
import { describe, expect, it } from "vitest";

import type { QuestionStatus } from "../../shared/types/question";
import { batchSchema, planReview } from "./batch";

describe("planReview（reviewed にする問題を選ぶ）", () => {
  const statuses: Record<string, QuestionStatus> = {
    "alg-0109": "verified",
    "alg-0110": "draft",
    "sec-0028": "reviewed",
  };

  it("verified の問題だけを選び、それ以外は理由つきで残す", () => {
    const plan = planReview(["alg-0109", "alg-0110", "sec-0028", "sec-0099"], (id) => statuses[id]);
    expect(plan.promote).toEqual(["alg-0109"]);
    expect(plan.skip).toEqual([
      { id: "alg-0110", status: "draft" },
      { id: "sec-0028", status: "reviewed" },
      { id: "sec-0099", status: "not-found" },
    ]);
  });
});

describe("batchSchema（バッチファイルの形）", () => {
  it("正しい形を受け付け、名前の形が違えば受け付けない", () => {
    expect(batchSchema.safeParse({ name: "batch-20261108-01", questionIds: ["alg-0109"] }).success).toBe(true);
    expect(batchSchema.safeParse({ name: "batch-1", questionIds: ["alg-0109"] }).success).toBe(false);
  });

  it("既存135問の再検証のバッチ（legacy-分野-連番）と、説明の note も受け付ける", () => {
    expect(
      batchSchema.safeParse({ name: "legacy-sec-03", note: "既存135問の再検証", questionIds: ["sec-0019"] }).success,
    ).toBe(true);
    expect(batchSchema.safeParse({ name: "legacy-net-01", questionIds: ["alg-0001"] }).success).toBe(false);
    // 古い書き方（ids）は受け付けない。一覧の名前を1つにそろえるため
    expect(batchSchema.safeParse({ name: "legacy-alg-01", ids: ["alg-0001"] }).success).toBe(false);
  });
});
