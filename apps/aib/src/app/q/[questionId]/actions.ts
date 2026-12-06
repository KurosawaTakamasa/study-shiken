/*
  ================================================================
  /q/[questionId] の採点（Server Action。S-2）
  ================================================================
  "use server" をファイルの先頭に書くと、このファイルの関数は「Server Action」（サーバー側で動く関数）になります。
  ブラウザの部品（packages/cert-ui の SnsAnswerPanel）からはふつうの関数のように呼べますが、中身はサーバーで動き、結果だけが届きます。

  ■ なぜサーバーで採点するのか（CLAUDE.md「絶対に守るルール」1）
    正解・解説をページと一緒にブラウザへ送ると、解く前に開発者ツールで答えが見えてしまうためです。

  ■ 届いた値を信じない
    Server Action は、画面を通さずにだれでも、どんな値でも送れます。問題の ID が「出してよい配信の問題」であること
    （練習・模擬試験の問題の ID は断る）と、答えの形は、共通の部品（packages/cert-ui/src/lib/sns.ts の gradeSnsAnswer）で必ず確かめます。
*/
"use server";

import { gradeSnsAnswer, type SnsGradeResult } from "@study-shiken/cert-ui/sns";

import { SNS } from "@/lib/sns";
import { getSnsKey } from "@/lib/sns-keys.server";

/**
 * 配信の問題を1問、採点する。
 *
 * @param questionId 問題の ID（例："aib-sns-0001"）
 * @param selected 選んだ答えの記号の並び
 * @returns 正誤と、正解・解説（形の違う値なら { ok: false }）
 */
export async function gradeSnsQuestion(questionId: string, selected: string[]): Promise<SnsGradeResult> {
  return gradeSnsAnswer(SNS, getSnsKey, questionId, selected);
}
