/*
  Lambda 関数 getPortalOverview の設定：入口（study-shiken.com）のマイページに出す、試験ごとの状況を返す（2026-11-29）。
  処理の中身は handler.ts にあります（docs/spec/10-multi-exam.md 9-11）。
  runtime・resourceGroupName の意味は submit-attempt/resource.ts の説明と同じです
  （Node.js 24 で動かす／データのテーブルと同じまとまりに入れて、循環参照を避ける）。
  読めるテーブルと、その名前（環境変数）、リンクの先の URL（FE_ORIGIN・AIF_ORIGIN）は amplify/backend.ts で渡します。
  基本情報と AWS AI の両方の記録を読むので、getMyStats（20秒）と同じ長さにしています。
*/
import { defineFunction } from "@aws-amplify/backend";

export const getPortalOverview = defineFunction({
  name: "getPortalOverview",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 20,
  resourceGroupName: "data",
});
