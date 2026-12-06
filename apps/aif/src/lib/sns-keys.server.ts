/*
  ================================================================
  X の「今日の1問」の配信の問題の、正解・解説（サーバー専用。S-2）
  ================================================================
  正解・解説は、解く前にブラウザへ送ってはいけないデータです（CLAUDE.md の「絶対に守るルール」1）。
  このファイルを使ってよいのは、答えのページの採点（src/app/q/[questionId]/actions.ts）と、
  配信の翌日からの解説（packages/cert-ui の SnsQuestionBody。配信の予定で、載せてよいかを確かめてから使う）だけです。

  import "server-only" があるので、ブラウザ側の部品（"use client"）から読み込むと、ビルドがエラーで止まります。
  うっかり画面の部品から読み込んで、正解がブラウザに届くプログラムに入ってしまうのを防ぐためです。
*/
import "server-only";

import type { SnsKey } from "@study-shiken/cert-core/sns";

import keysJson from "../../content/sns/keys.generated.json";

/** 正解・解説（packages/cert-core/scripts/build-sns.ts が作った形。問題がまだない間は空の配列） */
const SNS_KEYS = keysJson as unknown as SnsKey[];

/**
 * 配信の問題の正解・解説を1問返す。
 *
 * @param id 問題の ID（例："aif-sns-0001"）
 * @returns 正解・解説。その ID の問題がなければ undefined
 */
export function getSnsKey(id: string): SnsKey | undefined {
  return SNS_KEYS.find((key) => key.id === id);
}
