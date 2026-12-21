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
    注意：ログインを使うテスト（tests/e2e/helpers/local-api.ts で利用者を作るもの）は、手元の API（cf dev）の
    手元の D1 に利用者を作ります。公開された画面は別の環境のログインのしくみを使うので、ログインできません。
    公開された画面には、ゲストのテストだけを当てます。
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

/*
  ■ テストのプロセスごとに、送り元の IP を分ける（Cloudflare 移行の CF-6）
    API のログインのしくみは、同じ送り元から「ログインしているか」（/auth/get-session）などを聞く回数を
    1分に60回までにしています（apps/api/src/auth/index.ts の rateLimit）。手元の E2E は、どの通信も同じ送り元
    （自分のパソコン）から届くので、テストを何個も同時に流すと、すぐに制限に当たって「ゲスト」として扱われてしまいます。
    送り元の IP は、画面の Worker が cf-connecting-ip の見出しで API に渡します（packages/ui/src/api/proxy.ts）。
    本番では Cloudflare がこの見出しを必ず書きかえるので利用者は偽れませんが、手元の next dev はそのまま渡すので、
    テストのプロセス（TEST_WORKER_INDEX ＝ Playwright が付ける、プロセスの番号）ごとに違う値を付けて、制限を分けます。
    198.18.0.0/15 は、試験のために取っておかれた（実在しない）アドレスの範囲です。
*/
const workerIndex = Number(process.env.TEST_WORKER_INDEX ?? 0);
const testClientIp = `198.18.${process.pid % 250}.${(workerIndex % 250) + 1}`;

export default defineConfig({
  testDir: "tests/e2e",
  // 1つのテストの制限時間。開発サーバーは最初に開いたページのコンパイルに時間がかかるので、長めにしている
  timeout: 60_000,
  /*
    expect（画面に〜が出るのを待つ）の待ち時間。画面は API を呼ぶので、開発サーバーが API の取り次ぎ（/api/…）や
    ページを最初にコンパイルするときに数秒かかることがあり、標準の5秒より長くする
  */
  expect: { timeout: 20_000 },
  use: {
    baseURL: remoteBaseURL ?? "http://localhost:3000", // page.goto("/") と書いたときの基準の URL
    httpCredentials,
    // 公開された画面に当てるときは付けない（本物の Cloudflare では意味がないため）
    extraHTTPHeaders: remoteBaseURL ? undefined : { "cf-connecting-ip": testClientIp },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  /*
    テストの前に、2つのサーバーを起動しておく設定です（配列の順に起動する）。すでに起動しているときは、それをそのまま使います。
      1. API の Worker（apps/api。cf dev。http://localhost:8787）… 画面の /api/… は、ここへ取り次がれる（Cloudflare 移行の CF-6）。
         ログインを使うテストの利用者も、ここの手元の D1 に作る（tests/e2e/helpers/local-api.ts）
      2. 画面の開発サーバー（next dev。http://localhost:3000）
    /health は API が動いているかを確かめるだけの道（中身は { ok: true }）。
  */
  webServer: remoteBaseURL
    ? undefined
    : [
        {
          command: "npm run dev",
          cwd: "../api",
          url: "http://localhost:8787/health",
          reuseExistingServer: true,
          timeout: 120_000,
        },
        {
          command: "npm run dev",
          url: "http://localhost:3000/fe", // 住所の頭（basePath）/fe の下で動く（2026-12-21。docs/spec/23-path-migration.md）
          reuseExistingServer: true,
          timeout: 120_000,
        },
      ],
});
