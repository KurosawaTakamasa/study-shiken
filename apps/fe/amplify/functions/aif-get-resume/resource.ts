/*
  Lambda 関数 getAifResume の設定：AWS AI の解答中のセッション（続きから再開）を返す。
  処理の中身は handler.ts にあります（AWS AI プラクティショナー。MX-7 後半）。
  runtime・resourceGroupName の意味は submit-attempt/resource.ts の説明と同じです
  （Node.js 24 で動かす／データのテーブルと同じまとまりに入れて、循環参照を避ける）。
  読み書きできるテーブルと、その名前（環境変数）は amplify/backend.ts で、必要なものだけ渡します。
*/
import { defineFunction } from "@aws-amplify/backend";

export const getAifResume = defineFunction({
  name: "getAifResume",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 10,
  resourceGroupName: "data",
});
