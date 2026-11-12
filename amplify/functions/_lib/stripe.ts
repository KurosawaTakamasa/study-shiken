/*
  ================================================================
  Stripe の API を呼ぶ道具を作る（課金の Lambda で共通）
  ================================================================
  秘密鍵（STRIPE_SECRET_KEY）は、Amplify の secret() で Lambda の環境変数に渡されます
  （各関数の resource.ts）。コードやログには書きません（CLAUDE.md の「絶対に守るルール」3）。

  API バージョンは shared/billing.ts の STRIPE_API_VERSION（2026-03-25.dahlia）に固定します。
*/

import Stripe from "stripe";

import { STRIPE_API_VERSION, stripeKeyProblem } from "../../../shared/billing";

/*
  道具は1回だけ作って使い回します（Lambda は同じ実行環境を何回か使い回すため。db.ts の ddb と同じ考え方）。
  ただし、環境変数を読むのは最初に使うときにします（テストなどで、読み込んだだけでエラーにならないように）。
*/
let client: Stripe | null = null;

/**
 * Stripe の API を呼ぶ道具を返す。
 *
 * @throws 秘密鍵が設定されていない、またはこの環境で使えない鍵（本番でないのに本番モードの鍵など）のときはエラー
 */
export function stripe(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY が設定されていません");
  /*
    本番モードの鍵（sk_live_・rk_live_）は、本番（main ブランチ）の Lambda だけが使えます。
    環境変数 STRIPE_ALLOW_LIVE_KEY は、amplify/backend.ts が main のときだけ "true" にします。
    dev・sandbox で本番の鍵が使われると、テストのつもりの操作で本当に請求してしまうためです
    （判定の中身と理由は shared/billing.ts の stripeKeyProblem。単体テストあり）。
    本番の鍵への切り替えそのものは、開発者が手作業で行います（CLAUDE.md の「絶対に守るルール」4）。
  */
  const problem = stripeKeyProblem(key, process.env.STRIPE_ALLOW_LIVE_KEY === "true");
  if (problem) throw new Error(problem);
  client = new Stripe(key, { apiVersion: STRIPE_API_VERSION });
  return client;
}

/**
 * 画面から届いた「戻り先のサイト」（origin。例："https://dev.xxx.amplifyapp.com"）が、許可したものか確かめる。
 *
 * 支払いのあとの戻り先の URL を、画面から届いた値のまま Stripe に渡すと、
 * 他人のサイトへ移動させる罠（オープンリダイレクト）に使われるおそれがあります。
 * そこで、環境ごとに決めた一覧（環境変数 APP_ORIGINS。amplify/backend.ts で設定）にあるものだけを使います。
 *
 * @param origin 画面から届いた値
 * @returns 許可された origin
 * @throws 一覧にないときはエラー
 */
export function allowedOrigin(origin: string): string {
  const allowed = (process.env.APP_ORIGINS ?? "").split(",").filter(Boolean);
  if (!allowed.includes(origin)) throw new Error("このサイトからの申し込みは受け付けていません");
  return origin;
}
