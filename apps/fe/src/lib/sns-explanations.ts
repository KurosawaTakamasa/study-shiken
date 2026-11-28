/*
  ================================================================
  配信した問題の一覧と、配信が終わった問題の正解・解説（問題ページに最初から載せる分）
  ================================================================
  一覧ページ（/q）に並べる「配信した問題」も、ここで配信の予定から選びます（listDeliveredSnsQuestions）。
  問題ページの「前に配信した問題・次に配信した問題・同じ分野の問題」（getRelatedSnsQuestions）と、記事の「今日の1問」
  （listLatestDeliveredSnsQuestions）も、同じ「配信した問題」から選びます（2026-11-18 の SEO の更新：内部リンク）。
  sitemap.xml に書く「問題ページを最後に変えた日」も、ここで配信の予定から決めます（getSnsPageLastModified）。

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

import {
  deliveredSnsItems,
  isSnsExplanationPublic,
  isSnsPageIndexable,
  pickLatestDelivered,
  pickRelatedSnsQuestions,
  snsPageLastModified,
  snsQueueSchema,
} from "../../shared/sns";
import { getSnsKey } from "./sns-keys";
import { getPublicSnsBody } from "./sns-questions";
import type { QuestionBody, QuestionKey, SubCategory } from "@/types/question";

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

/**
 * 一覧ページ（/q）に並べる、配信した問題（今日の分まで）を、新しい順に返す。
 * 本番では確認済みの問題だけ（getPublicSnsBody）。正解・解説は入れない（一覧には題名に使う本文の情報だけ）。
 *
 * @param today 今日の日付（日本の日付）
 * @returns 配信の日・本文・解説を載せているか（hasExplanation ＝ 配信の翌日から true）
 */
export function listDeliveredSnsQuestions(
  today: string,
): { date: string; body: QuestionBody; hasExplanation: boolean }[] {
  return deliveredSnsItems(SNS_QUEUE, today).flatMap((item) => {
    const body = getPublicSnsBody(item.questionId);
    // flatMap で空の配列を返すと、その項目は結果に入らない（公開してよい本文がない問題を飛ばす）
    return body ? [{ date: item.date, body, hasExplanation: item.date < today }] : [];
  });
}

/**
 * 問題ページを最後に変えた日（sitemap.xml の lastModified。src/app/sitemap.ts）。
 * 決まりは shared/sns.ts の snsPageLastModified（配信の当日は配信の日、翌日からは解説が入った日）。
 *
 * @param questionId 問題ID（"sns-0001"）
 * @param today 今日の日付（日本の日付）
 * @returns "YYYY-MM-DD"。まだ配信していない問題は undefined
 */
export function getSnsPageLastModified(questionId: string, today: string): string | undefined {
  return snsPageLastModified(SNS_QUEUE, questionId, today);
}

/**
 * 問題ページを検索に出してよいか（sitemap.xml に入れるか。2026-11-21 の SEO の更新）。
 * 決まりは shared/sns.ts の isSnsPageIndexable（解説が載る日 ＝ 配信の翌日から）。
 * 同じ決まりで、配信前のページには src/proxy.ts が「noindex, follow」の応答ヘッダーを付けます。
 *
 * @param questionId 問題ID（"sns-0001"）
 * @param today 今日の日付（日本の日付）
 * @returns 検索に出してよければ true
 */
export function isSnsQuestionIndexable(questionId: string, today: string): boolean {
  return isSnsPageIndexable(SNS_QUEUE, questionId, today);
}

/** 問題ページ・記事からリンクする問題1問分（題名を作るための本文だけ。正解・解説は入れない） */
export type SnsQuestionLink = { id: string; subCategory: SubCategory; body: QuestionBody };

/**
 * 配信した問題を、リンク用の形（SnsQuestionLink）にして、新しい順に返す。
 *
 * @param today 今日の日付（日本の日付）
 */
function deliveredLinks(today: string): SnsQuestionLink[] {
  return listDeliveredSnsQuestions(today).map(({ body }) => ({ id: body.id, subCategory: body.subCategory, body }));
}

/**
 * 問題ページの下に出す「前に配信した問題・次に配信した問題・同じ分野の問題」（決まりは shared/sns.ts の pickRelatedSnsQuestions）。
 * 配信した問題（今日の分まで）だけから選ぶので、これから投稿する問題へのリンクは出ない。
 *
 * @param body 今のページの問題の本文
 * @param today 今日の日付（日本の日付）
 * @param sameFieldCount 同じ分野の問題を、いくつまで出すか
 */
export function getRelatedSnsQuestions(body: QuestionBody, today: string, sameFieldCount: number) {
  return pickRelatedSnsQuestions(deliveredLinks(today), body.id, body.subCategory, sameFieldCount);
}

/**
 * 記事の最後に並べる「今日の1問」。配信した問題を、新しい順に count 問まで返す（決まりは shared/sns.ts の pickLatestDelivered）。
 *
 * @param today 今日の日付（日本の日付）
 * @param count いくつまで返すか
 * @param subCategories 出す細かい分野（"array" など）。省略したときは、分野を問わず新しいものから
 */
export function listLatestDeliveredSnsQuestions(
  today: string,
  count: number,
  subCategories?: readonly SubCategory[],
): SnsQuestionLink[] {
  return pickLatestDelivered(deliveredLinks(today), count, subCategories);
}
