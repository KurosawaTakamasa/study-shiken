/*
  Playwright（本物のブラウザで画面を通して確かめるツール）の設定。
  開発サーバーのポートは、基本情報（apps/fe）が 3000、AWS AI（apps/aif）が 3001、入口（このアプリ）が 3002。
  同時に動かしても、ぶつからないようにするためです。
  公開された画面に当てるときは、E2E_BASE_URL に URL を入れる（そのときは開発サーバーを起動しない）。
*/
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 20_000 },
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3002" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:3002",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
