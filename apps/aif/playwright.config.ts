/*
  Playwright（本物のブラウザで画面を通して確かめるツール）の設定。
  基本情報のアプリ（apps/fe）は 3000 番、このアプリは 3001 番で開発サーバーを動かす（同時に動かせるように）。

  今の問題はすべて下書き（draft）なので、開発サーバーは AIF_ALLOW_DRAFT=1 を付けて起動する
  （src/lib/question-status.ts。本番では付けない）。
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
        command: "AIF_ALLOW_DRAFT=1 npm run dev",
        url: "http://localhost:3001",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
