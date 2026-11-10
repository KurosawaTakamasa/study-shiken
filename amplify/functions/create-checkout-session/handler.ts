/*
  ================================================================
  Lambda createCheckoutSession：支払いフォームの準備（Stripe の Checkout Session を作る）
  ================================================================
  だれが呼べるか：ログインユーザー
  受け取るもの：プラン（"monthly"＝月額プラン、"pass"＝3か月パック）、戻り先のサイト（origin）
  返すもの：clientSecret（画面が Stripe の支払いフォームを表示するのに使う合言葉）

  docs/spec/04-billing.md 4-1 の手順：
    1. 本人の Entitlement に Stripe の Customer がなければ作り、Entitlement に保存する
    2. プランの価格を lookup_key で探し、埋め込みフォーム用の Checkout Session を作る
    3. client_secret だけを返す（カード番号などは Stripe のフォームの中で入力され、このアプリには届かない）

  ■ ここでは「有料にしない」
    権利（有料会員）を付けるのは、Stripe から支払い完了の通知（Webhook）が届いたときだけです。
    画面の「支払いが終わった」という知らせは書き換えられるので、それを信じて有料にしないためです（4-1 の4）。
*/

import { isPremium } from "../../../shared/entitlement";
import { PLAN_CHECKOUT_MODES, PLAN_LOOKUP_KEYS, parsePlan } from "../../../shared/billing";
import type { Schema } from "../../data/resource";
import { readEntitlement, updateEntitlement } from "../_lib/entitlement-db";
import { requireSub } from "../_lib/identity";
import { allowedOrigin, stripe } from "../_lib/stripe";

/** 条件つき書き込みが「条件に合わない」で失敗したときのエラーか */
function isConditionFailed(e: unknown): boolean {
  return (e as { name?: string }).name === "ConditionalCheckFailedException";
}

/**
 * 本人の Stripe の Customer の ID を返す。なければ作って、Entitlement に保存する。
 *
 * 同時に2回呼ばれても Customer が2つできないように、2つの工夫をしています。
 *   - Stripe への作成の依頼に「冪等キー」（idempotencyKey）を付ける。同じキーの依頼は、Stripe が1回分として扱う
 *   - Entitlement への保存は「まだ Customer がないときだけ」の条件つきにする
 *
 * @param sub 本人の sub
 * @param email Customer に登録するメールアドレス（領収書の送り先。ログイン情報から取る）
 */
async function ensureCustomer(sub: string, email: string | undefined): Promise<string> {
  const ent = await readEntitlement(sub);
  if (ent?.stripeCustomerId) return ent.stripeCustomerId;

  const customer = await stripe().customers.create(
    {
      ...(email ? { email } : {}),
      // Webhook で「この Customer はだれか」を、Entitlement が見つからないときに確かめるための印
      metadata: { sub },
    },
    { idempotencyKey: `kamokub-customer-${sub}` },
  );

  try {
    await updateEntitlement(
      sub,
      { stripeCustomerId: customer.id },
      { expression: "attribute_not_exists(stripeCustomerId)" },
    );
    return customer.id;
  } catch (e) {
    if (!isConditionFailed(e)) throw e;
    // 同時に呼ばれた別の処理が、先に保存していた → そちらを使う
    const again = await readEntitlement(sub);
    if (!again?.stripeCustomerId) throw e;
    return again.stripeCustomerId;
  }
}

export const handler: Schema["createCheckoutSession"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const plan = parsePlan(event.arguments.plan);
  const origin = allowedOrigin(event.arguments.origin);

  // 月額プランが有効な人が、もう一度月額を申し込むのは止める（二重に課金されないように）
  const current = await readEntitlement(sub);
  if (plan === "monthly" && current && isPremium({ ...current, passExpiresAt: null }, new Date())) {
    throw new Error("すでに月額プランに登録しています");
  }

  // ログイン情報（Cognito の ID トークン）に入っているメールアドレス
  const claims = (event.identity as { claims?: Record<string, unknown> } | null)?.claims;
  const email = typeof claims?.email === "string" ? claims.email : undefined;
  const customerId = await ensureCustomer(sub, email);

  // 価格は ID ではなく lookup_key で探す（ID は環境ごとに違うため。scripts/stripe-setup.ts で作成）
  const prices = await stripe().prices.list({ lookup_keys: [PLAN_LOOKUP_KEYS[plan]], active: true });
  const price = prices.data[0];
  if (!price) throw new Error("料金の設定が見つかりません（scripts/stripe-setup.ts を実行してください）");

  const mode = PLAN_CHECKOUT_MODES[plan];
  const session = await stripe().checkout.sessions.create({
    // ---- Checkout Studio で決めた値（docs/stripe/checkout-studio.md）----
    ui_mode: "form", //                        アプリの画面の中に表示する埋め込みフォーム
    billing_address_collection: "auto",
    phone_number_collection: { enabled: false },
    automatic_tax: { enabled: false },
    submit_type: "auto",
    integration_identifier: "custom_embedded_web_0001",
    ...(mode === "subscription" ? { payment_method_collection: "always" as const } : {}),
    // ---- このアプリで決める値 ----
    mode,
    customer: customerId,
    client_reference_id: sub, // だれの支払いかの印（Webhook の確認用）
    line_items: [{ price: price.id, quantity: 1 }],
    // 支払いのあとの戻り先。{CHECKOUT_SESSION_ID} は Stripe が本物の ID に置き換える
    return_url: `${origin}/pricing/success?session_id={CHECKOUT_SESSION_ID}`,
    metadata: { sub, plan },
    // 支払いフォームの文言を日本語で表示する（指定しないと、ブラウザの言語によっては英語になる。M5）
    locale: "ja",
  });

  if (!session.client_secret) throw new Error("支払いフォームの準備ができませんでした");
  return { clientSecret: session.client_secret };
};
