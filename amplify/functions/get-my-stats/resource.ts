/*
  Lambda 関数 getMyStats の設定：マイページの成績（履歴・得点の推移・苦手分野・間違えた問題）。
  処理の中身は handler.ts にあります。
  runtime・resourceGroupName の意味は amplify/functions/get-set/resource.ts の説明と同じです。
  読み書きできるテーブルと、その名前（環境変数）は amplify/backend.ts で、必要なものだけ渡します。
*/
import { defineFunction } from "@aws-amplify/backend";

export const getMyStats = defineFunction({
  name: "getMyStats",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 20,
  resourceGroupName: "data",
});
