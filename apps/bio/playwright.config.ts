/*
  Playwright（本物のブラウザで画面を通して確かめるツール）の設定。
  ほかのアプリと同時に動かせるように、このアプリは 3004 番で開発サーバーを動かす
  （基本情報 3000・AWS AI 3001。情報Ⅰのアプリとも重ならない番号）。
  問題は決まった回（content/sets/sets.json）で出すので、特別な環境変数は要らない。
  バックエンド（Amplify）は使わない（ゲストだけのアプリ。11-biology.md 0章）。
  公開された画面（Cloudflare の dev の Worker など）に当てるときは、E2E_BASE_URL に URL を入れる（そのときは開発サーバーを起動しない）。
  dev の Worker は dev の入口へリンクするので、E2E_PORTAL_ORIGIN にもその URL を入れる（tests/e2e/bio.spec.ts の PORTAL）。
*/
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 20_000 },
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3004" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:3004/bio", // 住所の頭（basePath）/bio の下で動く（2026-12-21。docs/spec/23-path-migration.md）
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
