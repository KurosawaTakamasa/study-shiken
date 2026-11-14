/*
  Lambda 関数 rateQuestion の設定：問題の評価（星1〜5）を保存する（M10。有料会員のみ）。
  処理の中身は handler.ts にあります。
  runtime・resourceGroupName の意味は amplify/functions/get-set/resource.ts の説明と同じです。
  読み書きできるテーブルは amplify/backend.ts で、必要なものだけ渡します。
*/
import { defineFunction } from "@aws-amplify/backend";

export const rateQuestion = defineFunction({
  name: "rateQuestion",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 15,
  resourceGroupName: "data",
});
