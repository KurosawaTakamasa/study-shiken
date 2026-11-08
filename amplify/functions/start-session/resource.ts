/*
  Lambda 関数 startSession の設定：ログインユーザーの解答セッションを作り、終了時刻をサーバーの時刻で決める。
  処理の中身は handler.ts にあります。

  - runtime: 24 … Node.js 24 で動かす（Lambda の正式版で最新。手元は v26 だが、Lambda の 26 はまだプレビュー）
  - resourceGroupName: "data" … データ（DynamoDB のテーブル）と同じまとまりに入れる。
    この関数は API の処理役（ハンドラー）であり、しかもテーブルを直接読み書きするので、
    別のまとまりにすると「お互いがお互いを必要とする」循環参照になり、デプロイできなくなるため
    （docs/spec/02-data-model.md 2-3）
  - 読み書きできるテーブルと、その名前（環境変数）は amplify/backend.ts で、必要なものだけ渡す
*/
import { defineFunction } from "@aws-amplify/backend";

export const startSession = defineFunction({
  name: "startSession",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 15,
  resourceGroupName: "data",
});
