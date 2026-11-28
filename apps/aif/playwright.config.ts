/*
  Playwright（本物のブラウザで画面を通して確かめるツール）の設定。
  基本情報のアプリ（apps/fe）は 3000 番、このアプリは 3001 番で開発サーバーを動かす（同時に動かせるように）。

  問題は決まった回（content/sets/sets.json。reviewed の問題だけで組んだもの）で出すので、特別な環境変数は要らない
  （2026-11-29。それまでの AIF_ALLOW_DRAFT はなくした）。
*/
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 20_000 },
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3001" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:3001",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
