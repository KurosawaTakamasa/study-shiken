/*
  Playwright（本物のブラウザで画面を通して確かめるツール）の設定。
  基本情報は 3000 番、AWS AI は 3001 番、入口は 3002 番、このアプリ（情報Ⅰ）は 3003 番で開発サーバーを動かす（同時に動かせるように）。
  バックエンドを使わない（ゲストだけ。docs/spec/12-joho1.md 0章）ので、sandbox は要らない。
*/
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 20_000 },
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3003" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:3003/joho1", // 住所の頭（basePath）/joho1 の下で動く（2026-12-21。docs/spec/23-path-migration.md）
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
