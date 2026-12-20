/*
  Playwright（本物のブラウザで画面を通して確かめるツール）の設定。
  基本情報のアプリ（apps/fe）は 3000 番、このアプリ（Python 3 実践試験）は 3010 番で開発サーバーを動かす（同時に動かせるように。AIB は 3007、SC は 3008、G検定は 3009）。

  問題は決まった回（content/sets/sets.json。reviewed の問題だけで組んだもの）で出すので、特別な環境変数は要らない。

  ■ 手元の API も動かす（Cloudflare 移行の CF-6）
    ログイン・解答の記録は、API の Worker（apps/api）が受け持ちます。画面の /api/… は、手元では http://localhost:8787 へ取り次ぎます
    （src/app/api/[...path]/route.ts → packages/ui/src/api/proxy.ts）。
    そこで webServer を配列にして、先に API（cd ../api && npm run dev ＝ cf dev）、次に画面（next dev）を動かします。
    reuseExistingServer: true ＝ すでに動いていれば、それを使う（手元で動かしたままの API を止めたり、二重に動かしたりしない）。
    以前のように、基本情報の sandbox の amplify_outputs.json をコピーしておく必要はなくなりました。
*/
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 20_000 },
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3010" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  // テストを並べて動かす前に、開発サーバーの /api を1回呼んで準備を済ませる（理由は tests/e2e/global-setup.ts）
  globalSetup: "./tests/e2e/global-setup.ts",
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : [
        {
          // 手元の API（cf dev）。/health が { ok: true } を返せば、動いている
          command: "npm run dev",
          cwd: "../api",
          url: "http://localhost:8787/health",
          reuseExistingServer: true,
          timeout: 120_000,
        },
        {
          command: "npm run dev",
          url: "http://localhost:3010/python-jissen", // 住所の頭（basePath）/python-jissen の下で動く（2026-12-21。docs/spec/23-path-migration.md）
          reuseExistingServer: true,
          timeout: 120_000,
        },
      ],
});
