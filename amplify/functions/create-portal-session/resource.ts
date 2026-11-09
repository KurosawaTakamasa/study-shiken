/*
  Lambda 関数 createPortalSession の設定：プランの管理画面（Stripe Customer Portal）を開く。
  処理の中身は handler.ts にあります。
  secret("…") の意味は amplify/functions/create-checkout-session/resource.ts の説明と同じです。
*/
import { defineFunction, secret } from "@aws-amplify/backend";

export const createPortalSession = defineFunction({
  name: "createPortalSession",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 20,
  resourceGroupName: "data",
  environment: {
    STRIPE_SECRET_KEY: secret("STRIPE_SECRET_KEY"),
  },
});
