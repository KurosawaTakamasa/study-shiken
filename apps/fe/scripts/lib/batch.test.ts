/*
  scripts/lib/batch.ts（バッチのレビュー）の単体テスト。
*/
import { describe, expect, it } from "vitest";

import type { QuestionStatus } from "../../shared/types/question";
import { batchSchema, parseReviewArgs, planReview } from "./batch";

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

describe("parseReviewArgs（content:review の引数）", () => {
  it("バッチ名だけなら書き換える、--dry-run が付けば書き換えない（順番はどちらでもよい）", () => {
    expect(parseReviewArgs(["legacy-alg-01"])).toEqual({ ok: true, batchName: "legacy-alg-01", dryRun: false });
    expect(parseReviewArgs(["legacy-alg-01", "--dry-run"])).toEqual({ ok: true, batchName: "legacy-alg-01", dryRun: true });
    expect(parseReviewArgs(["--dry-run", "legacy-alg-01"])).toEqual({ ok: true, batchName: "legacy-alg-01", dryRun: true });
  });

  it("知らないオプション（--help など）が付いていたら、書き換えずにエラーにする", () => {
    // 確かめるつもりの --help で、本当に reviewed にしてしまったことがあるため（2026-11-10）
    expect(parseReviewArgs(["legacy-alg-01", "--help"]).ok).toBe(false);
    expect(parseReviewArgs(["legacy-alg-01", "--dryrun"]).ok).toBe(false);
  });

  it("バッチ名がない・2つ以上あるときはエラー", () => {
    expect(parseReviewArgs([]).ok).toBe(false);
    expect(parseReviewArgs(["--dry-run"]).ok).toBe(false);
    expect(parseReviewArgs(["legacy-alg-01", "legacy-alg-02"]).ok).toBe(false);
  });
});
