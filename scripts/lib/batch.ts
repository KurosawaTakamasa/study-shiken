/*
  ================================================================
  バッチ（問題の作成・検証・レビューの単位）
  ================================================================
  問題は10問ずつの「バッチ」で作り、検証し、開発者がレビューします。
  バッチの中身は content/questions/batches/<バッチ名>.json に、次の形で書きます。

    {
      "name": "batch-20261108-01",
      "questionIds": ["alg-0109", "alg-0110", "sec-0028"]
    }
*/

import { z } from "zod";

import { QUESTION_ID_PATTERN } from "../../shared/types/question-schema";
import type { QuestionStatus } from "../../shared/types/question";

/** バッチ名の形：batch-年月日-2桁の連番 */
export const BATCH_NAME_PATTERN = /^batch-\d{8}-\d{2}$/;

/** バッチファイルのスキーマ */
export const batchSchema = z.strictObject({
  name: z.string().regex(BATCH_NAME_PATTERN),
  questionIds: z.array(z.string().regex(QUESTION_ID_PATTERN)).min(1),
});

export type Batch = z.infer<typeof batchSchema>;

/** レビューの計画：どの問題を reviewed にし、どの問題をそのままにするか */
export type ReviewPlan = {
  promote: string[]; //                                 verified → reviewed にする問題
  skip: { id: string; status: QuestionStatus | "not-found" }[]; // そのままにする問題と、その理由（今の状態）
};

/**
 * バッチの問題のうち、reviewed にしてよいもの（status が verified のもの）を選ぶ。
 * verified 以外（draft や、すでに reviewed のものなど）は変えずに、理由を報告する。
 * AI の検証を通っていない問題を、うっかり公開できる状態にしないためである。
 *
 * @param questionIds バッチに含まれる問題ID
 * @param statusOf 問題IDから今の状態を返す関数（問題がなければ undefined）
 * @returns レビューの計画
 */
export function planReview(
  questionIds: string[],
  statusOf: (id: string) => QuestionStatus | undefined,
): ReviewPlan {
  const plan: ReviewPlan = { promote: [], skip: [] };
  for (const id of questionIds) {
    const status = statusOf(id);
    if (status === "verified") plan.promote.push(id);
    else plan.skip.push({ id, status: status ?? "not-found" });
  }
  return plan;
}
