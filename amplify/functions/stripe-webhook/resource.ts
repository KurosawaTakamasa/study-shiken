/*
  Lambda 関数 stripeWebhook の設定：Stripe からの通知（Webhook）を受けて、権利を更新する。
  処理の中身は handler.ts にあります。
  secret("…") の意味は amplify/functions/create-checkout-session/resource.ts の説明と同じです。

  - STRIPE_WEBHOOK_SECRET … 通知の署名を確かめるための合言葉（whsec_…）。scripts/stripe-setup.ts が
    Webhook を Stripe に登録したときに、SSM に直接保存します（画面には出さない）
  - この関数は AppSync からではなく、インターネットから URL（Function URL）で直接呼ばれます。
    URL の設定は amplify/backend.ts で行います（defineFunction には URL の設定がないため）
  - resourceGroupName: "data" … テーブルを直接読み書きするので、データと同じまとまりに入れる（循環参照を防ぐ）
*/
import { defineFunction, secret } from "@aws-amplify/backend";

export const stripeWebhook = defineFunction({
  name: "stripeWebhook",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 30,
  resourceGroupName: "data",
  environment: {
    STRIPE_SECRET_KEY: secret("STRIPE_SECRET_KEY"),
    STRIPE_WEBHOOK_SECRET: secret("STRIPE_WEBHOOK_SECRET"),
  },
});
