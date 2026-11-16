/*
  Lambda 関数 deleteAccount の設定：退会（本人のアカウントとデータを消す）。
  処理の中身は handler.ts にあります。
  runtime・resourceGroupName の意味は amplify/functions/get-set/resource.ts の説明と同じです。

  - timeoutSeconds: 60 … 何年も使った人は解答の記録が数千件になることもあるので、ほかの関数より長めにする
  - 読み書きできるテーブル、索引への検索、Cognito の権限は amplify/backend.ts で付けます。
  - 有料プランをやめた（2026-11-16）ので、Stripe の鍵（STRIPE_SECRET_KEY）は受け取りません。
    有料プランがあったころの、Stripe の解約までする版は、ブランチ paid-version に残しています。
*/
import { defineFunction } from "@aws-amplify/backend";

export const deleteAccount = defineFunction({
  name: "deleteAccount",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 60,
  resourceGroupName: "data",
});
