/*
  ================================================================
  どの状態の問題を出してよいか
  ================================================================
  本番に出してよいのは、status が reviewed（確認済み）か published（公開済み）の問題だけです（CLAUDE.md のルール6）。
  ただ、取り込んだばかりの問題はすべて draft（下書き）なので、画面を作って確かめる間（手元・dev）だけは、
  環境変数 AIF_ALLOW_DRAFT=1 を付けたときに限って draft も出せるようにします。
  本番の Amplify には AIF_ALLOW_DRAFT を設定しない（設定がなければ、draft は出ない）。

  画面にも Lambda にも関係しない純粋な関数なので、単体テストで確かめます。
*/

import type { QuestionStatus } from "./types";

/**
 * 環境変数から「draft も出してよいか」を読む。"1" のときだけ true（"true" や空文字は false にして、うっかりを防ぐ）。
 *
 * @param env 環境変数（ふつうは process.env）
 * @returns draft も出してよいなら true
 */
export function allowDraftFromEnv(env: Record<string, string | undefined>): boolean {
  return env.AIF_ALLOW_DRAFT === "1";
}

/**
 * その状態の問題を出してよいか。
 *
 * @param status 問題の状態
 * @param allowDraft draft も出してよいか（allowDraftFromEnv の結果）
 * @returns 出してよいなら true
 */
export function isUsable(status: QuestionStatus, allowDraft: boolean): boolean {
  if (status === "reviewed" || status === "published") return true;
  return status === "draft" && allowDraft;
}
