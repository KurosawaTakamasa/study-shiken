/*
  Lambda 関数 submitCertAttempt の設定：AWS 認定の解答を採点し、結果を保存して、正解・解説を返す。
  処理の中身は handler.ts にあります（AWS 認定 CLF・SAA で共通。AWS-7。docs/spec/13-aws-clf-saa.md 4-3）。
  runtime・resourceGroupName の意味は submit-attempt/resource.ts の説明と同じです
  （Node.js 24 で動かす／データのテーブルと同じまとまりに入れて、循環参照を避ける）。
  読み書きできるテーブルと、その名前（環境変数）は amplify/backend.ts で、必要なものだけ渡します。
*/
import { defineFunction } from "@aws-amplify/backend";

export const submitCertAttempt = defineFunction({
  name: "submitCertAttempt",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 15,
  resourceGroupName: "data",
});
