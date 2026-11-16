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
import type { QuestionBody } from "@/types/question";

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
