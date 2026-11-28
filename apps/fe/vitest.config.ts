/*
  Vitest（単体テストのツール）の設定です。
  単体テスト＝関数1つずつを、決まった入力で動かして、期待どおりの結果になるかを確かめるテストです。
  「〜.test.ts」という名前のファイルがテストです。画面の通し確認（Playwright）は tests/e2e/ にあり、
  そちらは Vitest では動かさないので、探す場所を shared/・scripts/・src/・amplify/functions/_lib/ に絞っています。
*/
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  /*
    "@/lib/…" のような書き方を、src/lib/… のことだと教える設定（tsconfig.json の paths と同じ）。
    Next.js は tsconfig.json を見て自分で読み替えますが、Vitest は読み替えないので、ここにも書きます。
    sitemap.xml（src/app/sitemap.ts）のように、ページ側のファイルをそのままテストするために足しました（2026-11-21）。
  */
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    // amplify/functions/_lib は、Lambda の部品のうち、AWS に触れずに確かめられる計算（OAuth の署名など）のテスト
    include: [
      "shared/**/*.test.ts",
      "scripts/**/*.test.ts",
      "src/**/*.test.{ts,tsx}",
      "amplify/functions/_lib/**/*.test.ts",
    ],
    environment: "node", // ブラウザではなく Node.js の上で動かす（今あるテストは画面を使わないため）
  },
});
