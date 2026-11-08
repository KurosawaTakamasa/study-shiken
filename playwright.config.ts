/*
  Playwright（画面の通し確認のツール）の設定です。
  本物のブラウザ（Chromium）を自動で操作して、「ページを開く→ボタンを押す→結果が出る」のような
  利用者の操作の流れが、最初から最後まで動くかを確かめます。テストは tests/e2e/ に置きます。
*/
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  // 1つのテストの制限時間。開発サーバーは最初に開いたページのコンパイルに時間がかかるので、長めにしている
  timeout: 60_000,
  /*
    expect（画面に〜が出るのを待つ）の待ち時間。M2 から画面が AWS の API（Lambda）を呼ぶようになり、
    最初の呼び出しは Lambda の起動（コールドスタート）で数秒かかることがあるので、標準の5秒より長くする
  */
  expect: { timeout: 20_000 },
  use: {
    baseURL: "http://localhost:3000", // page.goto("/") と書いたときの基準の URL
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  /*
    テストの前に開発サーバーを起動しておく設定です。
    すでに起動している（npm run dev 中）ときは、それをそのまま使います。
  */
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
