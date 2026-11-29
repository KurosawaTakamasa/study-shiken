/*
  Vitest（単体テストのツール）の設定。
  「〜.test.ts」が単体テスト。画面の通し確認（Playwright）は tests/e2e/ にあり、Vitest では動かさない。
  このアプリが使う純粋なロジック（packages/aif-core）のテストも、ここから一緒に動かす（npm run test で全部が通るように）。
  共通の画面の部品（packages/ui）の判定のテスト（引っぱって更新など）も、ここから動かす（2026-11-30。packages/ui には Vitest の設定がないため）。
*/
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  // "@/lib/…" を src/lib/… と読み替える（tsconfig.json の paths と同じ。Vitest は自分では読み替えないため）
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts", "../../packages/aif-core/src/**/*.test.ts", "../../packages/ui/src/**/*.test.ts"], environment: "node" },
});
