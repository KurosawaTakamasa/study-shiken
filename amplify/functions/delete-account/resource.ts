/*
  Lambda 関数 deleteAccount の設定：退会（本人のアカウントとデータを消す）。
  処理の中身は handler.ts にあります。
  runtime・resourceGroupName の意味は amplify/functions/get-set/resource.ts の説明と、
  secret("…") の意味は amplify/functions/create-checkout-session/resource.ts の説明と同じです。

  - STRIPE_SECRET_KEY … Customer に退会の印を付ける・開いている支払いフォーム（Checkout Session）を閉じる・
    月額プランを解約するのに使う（createPortalSession などと同じ名前の秘密の値を受け取る）
  - timeoutSeconds: 60 … 何年も使った人は解答の記録が数千件になることもあるので、ほかの関数より長めにする
  - 読み書きできるテーブル、索引への検索、Cognito の権限は amplify/backend.ts で付けます。
*/
import { defineFunction, secret } from "@aws-amplify/backend";

export const deleteAccount = defineFunction({
  name: "deleteAccount",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 60,
  resourceGroupName: "data",
  environment: {
    STRIPE_SECRET_KEY: secret("STRIPE_SECRET_KEY"),
  },
});
