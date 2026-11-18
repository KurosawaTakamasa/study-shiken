/*
  ================================================================
  公開の問題ページ（/q/[問題ID]）に出してよい問題を選ぶ
  ================================================================
  公開の問題ページと、その画像の URL の両方から使います（同じ決まりを2か所に書かないため）。

  出してよいのは、SNS の配信専用の問題（sns-0001〜）だけです。問題プールの問題（alg-・sec-）は、
  一覧（shared/sns-bodies.ts）に入っていないので、ID を指定されても見つかりません
  （ID を順に試して、模擬試験・練習の問題を前もって見られないようにするため。docs/spec/05-operations.md 6-3）。

  さらに本番では、開発者が確認した問題（status が reviewed か published）だけを出します。
  手元の開発サーバー（npm run dev）では、確認前の問題（draft・verified）も出して、見た目を確かめられるようにしています。
  process.env.NODE_ENV は、開発サーバーでは "development"、ビルドしたもの（本番など）では "production" になる値です。
*/

import { isPostableStatus } from "../../shared/sns";
import { getSnsBody, SNS_BODIES } from "../../shared/sns-bodies";
import { DIFFICULTY_LABELS, SUB_CATEGORY_LABELS, type QuestionBody } from "@/types/question";

/**
 * 公開の問題ページに出してよい問題の本文を返す。
 *
 * @param id URL の問題ID
 * @returns 本文。出せない（ない・配信専用でない・確認前）なら undefined
 */
export function getPublicSnsBody(id: string): QuestionBody | undefined {
  const body = getSnsBody(id);
  if (!body) return undefined;
  if (process.env.NODE_ENV === "production" && !isPostableStatus(body.status)) return undefined;
  return body;
}

/** 配信専用の問題の ID の一覧（ビルドのときに作っておくページの一覧に使う） */
export function allSnsQuestionIds(): string[] {
  return SNS_BODIES.map((body) => body.id);
}

/**
 * 問題の番号（"sns-0005" → 5）。題名・見出し・一覧に使う。
 *
 * @param id 配信専用の問題の ID
 */
export function snsQuestionNumber(id: string): number {
  return Number(id.slice("sns-".length));
}

/**
 * 問題を短く表す名前（例：「No.1：配列（アルゴリズム・基礎）」）。
 * 問題ページの題名・見出し（前に「今日の1問 」を付ける）と、ほかのページから問題ページへのリンクの文字に使う
 * （2026-11-18 の SEO の更新：内部リンク）。
 *
 * ■ なぜリンクの文字にも分野を入れるのか
 *   「次の問題」だけだと、押す前にどんな問題か分からず、検索エンジンにもリンク先の中身が伝わらない。
 *   リンクの文字（アンカーテキスト）に分野が入っていると、利用者も検索エンジンも、リンク先が何のページかを読み取れる。
 * ■ 答えの手がかりは入れない
 *   番号・細かい分野・難易度は、問題ページを開けば見える情報なので、リンクに書いても答えは漏れない。
 *
 * @param body 問題の本文
 * @returns 短い名前
 */
export function snsQuestionLabel(body: QuestionBody): string {
  const category = body.category === "algorithm" ? "アルゴリズム" : "情報セキュリティ";
  return `No.${snsQuestionNumber(body.id)}：${SUB_CATEGORY_LABELS[body.subCategory]}（${category}・${DIFFICULTY_LABELS[body.difficulty]}）`;
}
