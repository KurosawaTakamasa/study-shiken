/*
  Playwright（本物のブラウザで画面を通して確かめるツール）の設定。
  開発サーバーのポートは、基本情報（apps/fe）が 3000、AWS AI（apps/aif）が 3001、入口（このアプリ）が 3002。
  同時に動かしても、ぶつからないようにするためです。
  公開された画面に当てるときは、E2E_BASE_URL に URL を入れる（そのときは開発サーバーを起動しない）。

  ■ 手元の API も動かす（Cloudflare 移行の CF-6）
    ログイン・マイページの記録は、API の Worker（apps/api）が受け持ちます。画面の /api/… は、手元では http://localhost:8787 へ取り次ぎます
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
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3002" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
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
          url: "http://localhost:3002",
          reuseExistingServer: true,
          timeout: 120_000,
        },
      ],
});
