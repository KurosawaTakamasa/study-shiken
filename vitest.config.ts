/*
  Vitest（単体テストのツール）の設定です。
  単体テスト＝関数1つずつを、決まった入力で動かして、期待どおりの結果になるかを確かめるテストです。
  「〜.test.ts」という名前のファイルがテストです。画面の通し確認（Playwright）は tests/e2e/ にあり、
  そちらは Vitest では動かさないので、探す場所を shared/・scripts/・src/ に絞っています。
*/
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["shared/**/*.test.ts", "scripts/**/*.test.ts", "src/**/*.test.{ts,tsx}"],
    environment: "node", // ブラウザではなく Node.js の上で動かす（今あるテストは画面を使わないため）
  },
});
