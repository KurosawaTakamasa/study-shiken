"use server";
/*
  ================================================================
  サーバーアクション：ゲスト（ログインしない人）の出題と採点（AWS 認定 AI Business Strategist）
  ================================================================
  "use server" ＝ このファイルの関数を「サーバーで動く関数（サーバーアクション）」にする印です。
  ブラウザの部品からふつうの関数のように呼べますが、実際の処理はサーバーで動き、結果だけがブラウザに届きます。

  ■ だれが使うか
    ログインしない人（ゲスト）だけです。結果は保存しません。
    ログインしている人は、API の Worker の操作（startCertSession・submitCertAttempt）で解き、結果が記録に残ります。

  ■ 中身は共通の部品（packages/cert-ui/src/lib/guest.server.ts）
    ゲストが解ける回か（模擬試験の第1回と、各分野の練習の第1回だけ）を必ず確かめ、
    出題では問題文だけを、採点のあとで初めて正解・解説を返します（CLAUDE.md の「絶対に守るルール」1・2）。
    サーバーアクションは、だれでも好きな値で呼べる「公開の入口」なので、届いた値（回の ID・解答）は信用せずに確かめます。
    ここでは、このサイトの試験の設定と問題のファイルを渡すだけです。
*/

import { getExamSpec } from "@study-shiken/cert-core/exam-spec";
import { startGuest, submitGuest, type GradedExam, type StartedExam } from "@study-shiken/cert-ui/guest.server";

import { POOL } from "@/lib/pool.server";
import { SITE } from "@/lib/site";

/**
 * ゲストが回を始める（問題文だけを返す）。
 *
 * @param setId 回の ID（画面から届いた値。信用せずに確かめる）
 * @returns 問題文の並びと制限時間。ゲストの範囲の外なら ok: false（needsLogin: true）
 */
export async function startGuestExam(setId: unknown): Promise<StartedExam> {
  return startGuest(getExamSpec(SITE.exam), POOL, setId);
}

/**
 * ゲストの解答を採点する（保存しない）。
 *
 * @param setId 回の ID
 * @param answers 問題の ID → 選んだ記号の並び（信用せずに形を確かめる）
 * @returns 正答率・分野別の成績・問題ごとの正誤と解説
 */
export async function submitGuestExam(setId: unknown, answers: unknown): Promise<GradedExam> {
  return submitGuest(getExamSpec(SITE.exam), POOL, setId, answers);
}
