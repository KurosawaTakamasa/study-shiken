/*
  ================================================================
  E2E を始める前に1回だけ動く準備（Playwright の globalSetup。Cloudflare 移行の CF-6）
  ================================================================
  globalSetup は、webServer（playwright.config.ts）が API と画面の開発サーバーを動かしたあと、テストより先に1回だけ動きます。
  ここでは次の3つをします。

  1. 画面の開発サーバー（next dev）の /api/… を1回呼んで「温めて」おく
     /api/… を受ける共通の部品 proxyToApi（packages/ui/src/api/proxy.ts）は、まず OpenNext の getCloudflareContext を呼びます。
     next dev の中でこれを呼ぶと、OpenNext は wrangler の getPlatformProxy で、手元に小さな Workers の実行環境（workerd）を立ち上げます
     （立ち上げたあとは、プロセスの中に覚えておき、2回目からは使い回す）。
     ところが、覚える前に /api/… がいくつも同時に届くと（Playwright が4つのブラウザで並べて動かし、どのページもヘッダーが
     ログイン状態を /api/auth/get-session で読む）、それぞれが workerd を立ち上げ、同じ場所（G検定の apps/gk/.wrangler/state。このアプリでは apps/pyj/.wrangler/state）を取り合って
     「database is locked（SQLITE_BUSY）」で落ち、ログインや提出の通信が返らなくなりました。
     そこで、テストを並べて動かす前に1回だけ呼び、立ち上げを済ませておきます。
     （本当は proxy.ts の側で「立ち上げの途中の結果（Promise）を覚えて使い回す」か「開発のときは OpenNext を呼ばない」ようにすれば要らない。
      packages/ui を直したら、この手順は消してください）

  2. テスト用の利用者を用意する（共通の ensureLocalUser。動いている cf dev の中で SQL を流す。cf d1 raw --local は使わない）
  3. その利用者で1回だけログインし、ログインの印（cookie）を AUTH_STATE_FILE に書く
     API は、同じ送り元からのログインを1分に10回、新規登録を1分に5回までに制限しています（apps/api/src/auth/index.ts の rateLimit）。
     テストのたびに画面からログインすると、すぐに数を超えて 429（回数の制限）で断られるので、
     ログインそのものを確かめるテスト以外は、ここで書いた印を使い回します（user.spec.ts の test.use({ storageState })）。
     ほかのアプリの E2E と同じ手元の API を使うので、それでも 429 になったときは、1分待ってから1回だけやり直します。
*/

import fs from "node:fs";
import path from "node:path";

import { request, type FullConfig } from "@playwright/test";

import { AUTH_STATE_FILE, E2E_USER_LABEL, ensureLocalUser, USER_ENV, type LocalTestUser } from "./local-user";

/** 回数の制限が元に戻るまで待つ時間（API の rateLimit の window ＝ 60秒 に少し足す） */
const RATE_LIMIT_WAIT_MS = 61_000;

/**
 * 処理を1回試し、回数の制限（429）で失敗したときだけ、1分待ってからもう1回試す。
 *
 * @param run 試す処理。429 なら、メッセージに "429" を含むエラーを投げること
 * @returns 処理の結果
 */
async function retryOnRateLimit<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (e) {
    if (!(e instanceof Error && e.message.includes("429"))) throw e;
    console.log("手元の API の回数の制限にかかったので、1分待ってからやり直します");
    await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_WAIT_MS));
    return run();
  }
}

/**
 * 画面の開発サーバー経由でログインし、ログインの印（cookie）を AUTH_STATE_FILE に書く。
 *
 * @param baseURL 画面のサイト（例：http://localhost:3010）
 * @param user ログインする利用者
 */
async function saveLoginState(baseURL: string, user: LocalTestUser): Promise<void> {
  // request.newContext ＝ ブラウザを開かずに HTTP を送る道具。受け取った cookie を覚え、storageState で書き出せる
  const ctx = await request.newContext({ baseURL });
  try {
    const res = await ctx.post("/python-jissen/api/auth/sign-in/email", {
      data: { email: user.email, password: user.password, rememberMe: true },
      // ログインのしくみは、送り元のサイト（origin）が決まったものかを確かめるので、画面のサイトを付ける
      headers: { origin: new URL(baseURL).origin },
    });
    if (!res.ok()) throw new Error(`テスト用の利用者でログインできませんでした（状態番号 ${res.status()}）`);
    fs.mkdirSync(path.dirname(AUTH_STATE_FILE), { recursive: true });
    await ctx.storageState({ path: AUTH_STATE_FILE });
  } finally {
    await ctx.dispose();
  }
}

/**
 * E2E の前の準備（ファイル先頭の1〜3）。
 *
 * @param config Playwright の設定（baseURL を読む）
 */
export default async function globalSetup(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0]?.use.baseURL ?? "http://localhost:3010";

  // 1. /api を温める（本番などの URL に向けて流すとき＝E2E_BASE_URL は、next dev ではないので要らない）
  if (!process.env.E2E_BASE_URL) {
    // 初めて組み立てるときは時間がかかるので、最大2分待つ（AbortSignal.timeout ＝ 決まった時間で通信をやめる合図）
    const res = await fetch(new URL("/python-jissen/api/auth/get-session", baseURL), { signal: AbortSignal.timeout(120_000) });
    if (!res.ok) {
      throw new Error(`開発サーバーの /api に届きませんでした（状態番号 ${res.status}。apps/api で npm run dev が動いているか確かめてください）`);
    }
  }

  // 2. 利用者を用意し、テストのプロセスへ環境変数で渡す
  const user = await retryOnRateLimit(() => ensureLocalUser(E2E_USER_LABEL));
  process.env[USER_ENV.email] = user.email;
  process.env[USER_ENV.password] = user.password;

  // 3. 1回だけログインして、ログインの印を書いておく
  await retryOnRateLimit(() => saveLoginState(baseURL, user));
}
