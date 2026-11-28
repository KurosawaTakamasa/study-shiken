/*
  Lambda 関数 getQuestions の設定：1問ずつモードの問題を返す（有料会員のみ）。
  処理の中身は handler.ts にあります。
  runtime・resourceGroupName の意味は amplify/functions/get-set/resource.ts の説明と同じです。
  読み書きできるテーブルと、その名前（環境変数）は amplify/backend.ts で、必要なものだけ渡します。
*/
import { defineFunction } from "@aws-amplify/backend";

export const getQuestions = defineFunction({
  name: "getQuestions",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 15,
  resourceGroupName: "data",
});
