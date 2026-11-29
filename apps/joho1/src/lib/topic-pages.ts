/*
  ================================================================
  論点のページ（/topics/<ID>）を作る論点と、ページに出す中身を決める（サーバーで使う）
  ================================================================
  90論点＋追加の7論点（packages/joho1-core/src/topics.ts）のうち、ページを作るのは
  「用語が1つ以上ある」か「論点の練習の回がある」論点だけです。
  中身のないページ（名前だけのページ）を検索エンジンに見せると、サイト全体が「中身の薄いサイト」と見られやすく、
  読む人にも役に立たないためです。用語や問題が増えると、ページも自動で増えます。

  回の一覧（src/lib/questions.server.ts の loadSets）を読むので、サーバーの部品・sitemap.ts からだけ使います。
*/

import type { Joho1Set } from "@study-shiken/joho1-core/sets";
import { TOPICS, type Topic } from "@study-shiken/joho1-core/topics";
import { wordsForTopic } from "@study-shiken/joho1-core/words";

import { loadSets } from "@/lib/questions.server";

/**
 * 論点の練習の回（その論点が主な論点の回）を返す。
 *
 * @param topicId 論点の ID
 * @returns 回の並び（番号の順）
 */
export function practiceSetsFor(topicId: string): Joho1Set[] {
  return loadSets().filter((s) => s.mode === "topic" && s.topic === topicId);
}

/**
 * ページを作る論点の一覧（重要度の順）。
 *
 * @returns 論点の並び
 */
export function topicsWithPage(): Topic[] {
  return TOPICS.filter((t) => wordsForTopic(t.id).length > 0 || practiceSetsFor(t.id).length > 0);
}

/**
 * 論点のページがあるかを返す（ほかのページから、論点のページへリンクしてよいかを決めるため）。
 *
 * @param topicId 論点の ID
 * @returns ページがあれば true
 */
export function hasTopicPage(topicId: string): boolean {
  return topicsWithPage().some((t) => t.id === topicId);
}

/**
 * 論点の名前の短い形（「（…）」の補足を外したもの。題名に使う。長すぎると検索結果で切れるため）。
 *
 * @param name 論点の名前
 * @returns 短い名前
 */
export function shortTopicName(name: string): string {
  return name.replace(/（.*$/, "").trim() || name;
}
