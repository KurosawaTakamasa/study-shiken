/*
  Lambda 関数 submitDailyQuestion の設定：今日のおすすめ問題（M11）のゲストの採点（保存しない）。
  処理の中身は handler.ts にあります。
  runtime・resourceGroupName の意味は amplify/functions/get-set/resource.ts の説明と同じです。
  読み書きできるテーブルと、その名前（環境変数）は amplify/backend.ts で、必要なものだけ渡します（書き込みはなし）。
*/
import { defineFunction } from "@aws-amplify/backend";

export const submitDailyQuestion = defineFunction({
  name: "submitDailyQuestion",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 15,
  resourceGroupName: "data",
});
