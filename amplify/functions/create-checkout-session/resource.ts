/*
  Lambda 関数 createCheckoutSession の設定：支払いフォームの準備（Stripe の Checkout Session を作る）。
  処理の中身は handler.ts にあります。
  runtime・resourceGroupName の意味は amplify/functions/get-set/resource.ts の説明と同じです。

  environment の secret("…") ＝ 秘密の値（Stripe の鍵など）を、コードに書かずに Lambda に渡すしくみ。
  値は `npx ampx sandbox secret set <名前>`（Amplify Hosting のブランチはコンソール）で登録し、
  裏側の SSM Parameter Store に暗号化して保存されます（CLAUDE.md の「絶対に守るルール」3）。
*/
import { defineFunction, secret } from "@aws-amplify/backend";

export const createCheckoutSession = defineFunction({
  name: "createCheckoutSession",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 20,
  resourceGroupName: "data",
  environment: {
    STRIPE_SECRET_KEY: secret("STRIPE_SECRET_KEY"),
  },
});
