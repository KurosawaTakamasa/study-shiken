/*
  Playwright（画面の通し確認のツール）の設定です。
  本物のブラウザ（Chromium）を自動で操作して、「ページを開く→ボタンを押す→結果が出る」のような
  利用者の操作の流れが、最初から最後まで動くかを確かめます。テストは tests/e2e/ に置きます。
*/
import { defineConfig, devices } from "@playwright/test";

/*
  ■ 公開された画面に対して動かすとき（E2E_BASE_URL）
    E2E_BASE_URL=https://dev.d2qyfr6ai85ouq.amplifyapp.com npx playwright test tests/e2e/exam.spec.ts
    のように、環境変数 E2E_BASE_URL に URL を入れると、手元の開発サーバーではなく、その URL の画面を確かめます。
    そのときは開発サーバーを起動しません（webServer を付けない）。
    注意：ログインを使うテスト（tests/integration/test-users.ts で利用者を作るもの）は、手元の
    amplify_outputs.json（sandbox）の Cognito に利用者を作ります。公開された画面は別の環境（dev など）の
    Cognito を使うので、ログインできません。公開された画面には、ゲストのテストだけを当てます。
*/
const remoteBaseURL = process.env.E2E_BASE_URL;

/*
  ■ アクセス制限（パスワード）のかかった画面に当てるとき（E2E_HTTP_USER・E2E_HTTP_PASSWORD）
    公開前の本番（main）には、Amplify のアクセス制限（ブラウザがユーザー名とパスワードを聞く、Basic 認証）を
    かけています。この2つの環境変数を入れると、Playwright がそれを自動で入力します。
    パスワードはコードやコミットに書かないため、環境変数でだけ受け取ります。
*/
const httpCredentials =
  process.env.E2E_HTTP_USER && process.env.E2E_HTTP_PASSWORD
    ? { username: process.env.E2E_HTTP_USER, password: process.env.E2E_HTTP_PASSWORD }
    : undefined;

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
    baseURL: remoteBaseURL ?? "http://localhost:3000", // page.goto("/") と書いたときの基準の URL
    httpCredentials,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  /*
    テストの前に開発サーバーを起動しておく設定です。
    すでに起動している（npm run dev 中）ときは、それをそのまま使います。
  */
  webServer: remoteBaseURL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:3000",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
