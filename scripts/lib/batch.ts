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

/**
 * バッチ名の形。次の2つを受け付ける。
 *   - batch-年月日-2桁の連番（新しく作る・直した問題のバッチ。例：batch-20261110-01）
 *   - legacy-分野-2桁の連番（既存135問の再検証のバッチ。例：legacy-alg-01。2026-11-10 に作った14個）
 * 既存135問は legacy-* の14個にちょうど1回ずつ入っているので、開発者のレビュー（content:review）も
 * この単位で行う（docs/review/legacy-review.md）。
 */
export const BATCH_NAME_PATTERN = /^(batch-\d{8}|legacy-(alg|sec))-\d{2}$/;

/** バッチファイルのスキーマ */
export const batchSchema = z.strictObject({
  name: z.string().regex(BATCH_NAME_PATTERN),
  // バッチの説明（任意。legacy-* のバッチで「何のために作ったか」を残している）
  note: z.string().optional(),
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

/** content:review の引数を読んだ結果 */
export type ReviewArgs = { ok: true; batchName: string; dryRun: boolean } | { ok: false; error: string };

/** content:review が受け付けるオプション */
const REVIEW_OPTIONS = ["--dry-run"];

/**
 * content:review のコマンドラインの引数を読む。
 *
 * --dry-run（ドライラン＝本番の前の「試し」の実行）を付けると、reviewed にする問題の一覧を表示するだけで、
 * ファイルは書き換えない。
 * 知らないオプション（--help など）が付いていたら、書き換えずにエラーにする。
 * 以前は知らないオプションを無視して、そのまま reviewed にしていた。そのため、確かめるつもりで
 * --help を付けて実行したら、本当に書き換わってしまったことがある（2026-11-10）。
 *
 * @param argv process.argv の3番目から後（コマンドの名前とスクリプトのパスを除いたもの）
 * @returns 読めたらバッチ名と dryRun。読めなければエラーの文
 */
export function parseReviewArgs(argv: string[]): ReviewArgs {
  const usage = "使い方: npm run content:review -- <バッチ名> [--dry-run]";
  const options = argv.filter((a) => a.startsWith("-"));
  const unknown = options.filter((a) => !REVIEW_OPTIONS.includes(a));
  if (unknown.length > 0) return { ok: false, error: `知らないオプションです：${unknown.join(" ")}\n${usage}` };

  const names = argv.filter((a) => !a.startsWith("-"));
  if (names.length !== 1) return { ok: false, error: usage };
  return { ok: true, batchName: names[0], dryRun: options.includes("--dry-run") };
}
