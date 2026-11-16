/*
  ================================================================
  配信が終わった問題の正解・解説（問題ページに最初から載せる分）
  ================================================================
  公開の問題ページ（/q/[問題ID]）は、ふだんは「解答する」を押したあとに正解・解説が届きます。
  ただし、配信の翌日からは、検索エンジンにも内容が伝わるよう、解説を最初から HTML に入れます
  （2026-11-16 の SEO の更新。開発者の了承。決まりは shared/sns.ts の isSnsExplanationPublic）。

  このファイルは、その「載せてよいか」を配信の予定（content/sns/queue.json）で確かめてから、
  正解・解説（src/lib/sns-keys.ts）を渡します。配信の当日より前の問題には、何も渡しません。

  import "server-only" があるので、ブラウザ側の部品（"use client"）から読み込むとビルドが止まります。
  載せてよいかの判断をブラウザでしてしまうと、ブラウザに全問の正解が届いてしまうためです（CLAUDE.md の「絶対に守るルール」1）。

  queue.json を fs で読まずに import で取り込むのは、Lambda（sns-daily-post）と同じく、
  ビルドのときの中身で固定され、どこで動かしても同じものを読めるようにするためです。
*/
import "server-only";

import queueJson from "../../content/sns/queue.json";

import { isSnsExplanationPublic, snsQueueSchema } from "../../shared/sns";
import { getSnsKey } from "./sns-keys";
import type { QuestionKey } from "@/types/question";

/** 配信の予定（形を確かめたもの） */
const SNS_QUEUE = snsQueueSchema.parse(queueJson);

/**
 * 配信が終わった問題なら、その配信の日と正解・解説を返す。
 *
 * @param questionId 問題ID（"sns-0001"）
 * @param today 今日の日付（日本の日付。"2026-11-20"）
 * @returns 載せてよければ { date, key }。まだ配信していない・当日・予定にないなら undefined
 */
export function getPastSnsExplanation(questionId: string, today: string): { date: string; key: QuestionKey } | undefined {
  if (!isSnsExplanationPublic(SNS_QUEUE, questionId, today)) return undefined;
  const key = getSnsKey(questionId);
  const date = SNS_QUEUE.find((item) => item.questionId === questionId && item.approved)?.date;
  return key && date ? { date, key } : undefined;
}
