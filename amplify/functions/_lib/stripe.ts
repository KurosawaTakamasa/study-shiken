/*
  ================================================================
  Stripe の API を呼ぶ道具を作る（課金の Lambda で共通）
  ================================================================
  秘密鍵（STRIPE_SECRET_KEY）は、Amplify の secret() で Lambda の環境変数に渡されます
  （各関数の resource.ts）。コードやログには書きません（CLAUDE.md の「絶対に守るルール」3）。

  API バージョンは shared/billing.ts の STRIPE_API_VERSION（2026-03-25.dahlia）に固定します。
*/

import Stripe from "stripe";

import { STRIPE_API_VERSION } from "../../../shared/billing";

/*
  道具は1回だけ作って使い回します（Lambda は同じ実行環境を何回か使い回すため。db.ts の ddb と同じ考え方）。
  ただし、環境変数を読むのは最初に使うときにします（テストなどで、読み込んだだけでエラーにならないように）。
*/
let client: Stripe | null = null;

/**
 * Stripe の API を呼ぶ道具を返す。
 *
 * @throws 秘密鍵が設定されていない、またはテストモードの鍵でない（M4 の間はテストモードだけを使う）ときはエラー
 */
export function stripe(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY が設定されていません");
  /*
    本番の鍵（sk_live_）への切り替えは、公開前に開発者が手作業で行います（CLAUDE.md の「絶対に守るルール」4）。
    そのときに、ここで本番の鍵を受け付けるように直します（公開前チェックの項目）。
  */
  if (!key.startsWith("sk_test_") && !key.startsWith("rk_test_")) {
    throw new Error("STRIPE_SECRET_KEY がテストモードの鍵ではありません");
  }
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
