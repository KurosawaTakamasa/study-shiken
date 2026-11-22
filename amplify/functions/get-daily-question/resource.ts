/*
  Lambda 関数 getDailyQuestion の設定：今日のおすすめ問題（M11）の本文を返す（ゲスト・ログインユーザー）。
  処理の中身は handler.ts にあります。
  runtime・resourceGroupName の意味は amplify/functions/get-set/resource.ts の説明と同じです。
  読み書きできるテーブルと、その名前（環境変数）は amplify/backend.ts で、必要なものだけ渡します
  （正解・解説の QuestionKey は読めない）。
*/
import { defineFunction } from "@aws-amplify/backend";

export const getDailyQuestion = defineFunction({
  name: "getDailyQuestion",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 15,
  resourceGroupName: "data",
});
