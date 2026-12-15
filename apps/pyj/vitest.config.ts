/*
  Vitest（単体テストのツール）の設定。
  「〜.test.ts」が単体テスト。画面の通し確認（Playwright）は tests/e2e/ にあり、Vitest では動かさない。
  CLF・SAA のサイトと共有する画面の部品（packages/cert-ui）の単体テストも、ここから一緒に動かす
  （packages/cert-ui には Vitest の設定がないため。CLF・SAA のアプリからも同じテストが動く）。
  試験のロジック（packages/cert-core）のテストは、cert-core の中で動かす（npm run test -w @study-shiken/cert-core）。
*/
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  // "@/lib/…" を src/lib/… と読み替える（tsconfig.json の paths と同じ。Vitest は自分では読み替えないため）
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["src/**/*.test.{ts,tsx}", "../../packages/cert-ui/src/**/*.test.{ts,tsx}"], environment: "node" },
});
