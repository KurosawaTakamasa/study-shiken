/*
  ================================================================
  Lambda createPortalSession：プランの管理画面（Stripe Customer Portal）を開く
  ================================================================
  だれが呼べるか：ログインユーザー（Stripe の Customer がある人）
  受け取るもの：戻り先のサイト（origin）
  返すもの：url（Stripe の管理画面の URL。画面はそこへ移動する）

  解約・カードの変更・領収書の確認は、Stripe の Customer Portal に任せます（04-billing.md 4-3）。
  Portal でした変更は、Stripe から Webhook で届き、stripeWebhook が Entitlement に反映します。
  Portal の設定（解約は期間末、プラン変更なし）は、Stripe のダッシュボードで開発者が行います
  （docs/stripe/portal-setup.md）。
*/

import type { Schema } from "../../data/resource";
import { readEntitlement } from "../_lib/entitlement-db";
import { requireSub } from "../_lib/identity";
import { allowedOrigin, stripe } from "../_lib/stripe";

export const handler: Schema["createPortalSession"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const origin = allowedOrigin(event.arguments.origin);

  // Customer は、本人の Entitlement に保存されたものだけを使う（画面から ID を受け取らない）
  const ent = await readEntitlement(sub);
  if (!ent?.stripeCustomerId) throw new Error("まだ購入の記録がありません");

  const session = await stripe().billingPortal.sessions.create({
    customer: ent.stripeCustomerId,
    return_url: `${origin}/pricing`,
  });
  return { url: session.url };
};
