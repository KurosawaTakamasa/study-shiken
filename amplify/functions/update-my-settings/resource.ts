/*
  Lambda 関数 updateMySettings の設定：本人の設定（受験日）を保存する。
  処理の中身は handler.ts にあります。
  runtime・resourceGroupName の意味は amplify/functions/get-set/resource.ts の説明と同じです。
  読み書きできるテーブルと、その名前（環境変数）は amplify/backend.ts で、必要なものだけ渡します。
*/
import { defineFunction } from "@aws-amplify/backend";

export const updateMySettings = defineFunction({
  name: "updateMySettings",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 20,
  resourceGroupName: "data",
});
