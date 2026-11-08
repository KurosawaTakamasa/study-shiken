/*
  ================================================================
  「有料会員だけが使える API」の入口の確認（Lambda で共通）
  ================================================================
  1問ずつモード・解き直し（getQuestions・submitSingle・getRetryQuestions）は、有料会員だけの機能です。
  画面でも、有料会員でない人には案内だけを出しますが、画面の表示は書き換えられるので、
  Lambda の最初で必ずここを通し、サーバー側でも確かめます（CLAUDE.md の「絶対に守るルール」2）。
*/

import { isPremium } from "../../../shared/entitlement";
import { getEntitlement } from "./db";
import { requireSub } from "./identity";

/**
 * 呼んだ人がログインしていて、有料会員であることを確かめる。
 *
 * @param identity event.identity（AppSync が入れたもの。画面からは書き換えられない）
 * @returns 本人の sub
 * @throws ゲスト、または有料会員でなければエラー（本文・解説は何も返さない）
 */
export async function requirePremium(identity: unknown): Promise<string> {
  const sub = requireSub(identity);
  if (!isPremium(await getEntitlement(sub), new Date())) {
    throw new Error("この機能は有料会員向けです");
  }
  return sub;
}
