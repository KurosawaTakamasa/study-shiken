/*
  ================================================================
  API の結合テストの道具（Cloudflare 移行の CF-2・CF-3）
  ================================================================
  結合テスト ＝ API の操作を、本物と同じ D1（SQLite）に対して動かし、表に書かれた中身まで確かめるテストです。
  今の AWS では、自分専用の AWS の環境（sandbox）を立ててから流していましたが、
  D1 は手元で本物と同じものが動くので、ネットにつながずに数秒で流せます。

  ■ しくみ
    - Miniflare（Cloudflare の手元用の再現の道具。cf dev の中でも使われている）で、D1 を手元の Node.js の中に作る。
      本物と同じ SQLite で、ファイルに残さない（テストのたびに空の DB から始める）。
      設定の値（AUTH_BASE_URL など）は、テスト用の値をここで渡す（本番の値は cloudflare.config.ts）
    - migrations/ の SQL を、番号の順に流して表を作る（本番で cf d1 migrations apply が流すのと同じファイル）
    - メールは送らずに mails の配列にためる（届いた確認コードを、テストで読むため）
    - 呼んだ人の割り出し方は2通り：
        testUsers: true（ふだん）… 見出し x-test-user の値を「呼んだ人の ID」とみなす。記録の操作のテストを短く書くため。
          この見出しを読むのはこのファイルだけで、本番の入口（src/index.ts）はこの割り出し方を使いません
          （本番で、見出しを書くだけで他人になれる、ということは起きない）
        testUsers: false … 本番と同じく、Better Auth のログインの印（cookie）で割り出す。ログインのテストで使う
*/

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { convertV4MiniflareOptions, Miniflare } from "miniflare";

import { createApp } from "../src/app";
import type { Bindings } from "../src/env";
import type { UserResolver } from "../src/lib/auth";
import type { LegacyVerifier } from "../src/lib/cognito-srp";
import type { Mail } from "../src/lib/mail";

const API_DIR = join(import.meta.dirname, "..");

/** テストで使う画面のサイト（ログインなどの書き込みを受け付ける相手） */
export const TEST_ORIGIN = "http://localhost:3002";

/** テスト用：見出し x-test-user を呼んだ人の ID、x-test-admin: 1 を管理者とみなす */
const testResolver: UserResolver = async (req) => {
  const id = req.headers.get("x-test-user");
  return id ? { id, isAdmin: req.headers.get("x-test-admin") === "1" } : null;
};

/**
 * migrations/ の SQL ファイルを、名前の順に D1 に流す。
 * SQL ファイルには複数の文があるので、「;」で終わる行で区切って1文ずつにし、まとめて（batch）流す。
 * 「--」で始まる行（説明）は捨てる。
 */
async function applyMigrations(db: D1Database): Promise<void> {
  const dir = join(API_DIR, "migrations");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    const sql = readFileSync(join(dir, file), "utf8")
      .split("\n")
      .map((line) => line.replace(/\s--\s.*$/, "")) // 行の終わりの説明を捨てる
      .filter((line) => !line.trimStart().startsWith("--"))
      .join("\n");
    const statements = sql
      .split(/;\s*\n/)
      .map((s) => s.trim().replace(/;$/, ""))
      .filter((s) => s.length > 0);
    await db.batch(statements.map((s) => db.prepare(s)));
  }
}

/**
 * 空の D1 と、それにつないだ API を用意する。テストのファイルごとに1回呼び、最後に dispose で片づける。
 *
 * @param options.testUsers 見出し x-test-user で呼んだ人を決めるか（省略なら true）
 * @param options.legacy 今の Cognito の代わりの確かめ方（Cognito から移すテストで使う）
 * @returns call … 操作を呼ぶ関数、auth … ログインの入口を呼ぶ関数、db … 表を直接確かめるための D1、mails … 送ったメール
 */
export async function setupApi(options: { testUsers?: boolean; legacy?: LegacyVerifier } = {}) {
  // D1 を1つ持つだけの、空の Worker を手元で動かす（API そのものは、下の createApp で Node.js の中で動かす）
  // convertV4MiniflareOptions ＝ Miniflare 4 までの短い書き方の設定を、5 の形に直す関数
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: "export default { fetch() { return new Response('') } }",
      d1Databases: { DB: "test" },
      r2Buckets: ["BACKUP", "AVATARS"],
    }),
  );
  const env: Bindings = {
    DB: (await mf.getD1Database("DB")) as unknown as D1Database,
    BACKUP: (await mf.getR2Bucket("BACKUP")) as unknown as R2Bucket,
    AVATARS: (await mf.getR2Bucket("AVATARS")) as unknown as R2Bucket,
    BETTER_AUTH_SECRET: "test-only-secret-0123456789abcdef0123456789",
    AUTH_BASE_URL: "http://localhost:8787",
    TRUSTED_ORIGINS: TEST_ORIGIN,
    COOKIE_DOMAIN: "",
    MAIL_MODE: "log",
    LEGACY_MIGRATION_UNTIL: options.legacy ? "2999-12-31" : undefined,
    SHARE_TOKEN_SECRET: "test-only-share-secret-0123456789abcdef",
    ADMIN_NOTICE_EMAIL: "admin@example.com",
    FE_ORIGIN: "http://localhost:3000",
    AIF_ORIGIN: "http://localhost:3001",
    CLF_ORIGIN: "http://localhost:3005",
    SAA_ORIGIN: "http://localhost:3006",
    AIB_ORIGIN: "http://localhost:3007",
    SC_ORIGIN: "http://localhost:3008",
    GK_ORIGIN: "http://localhost:3009",
    PYJ_ORIGIN: "http://localhost:3010",
    DVA_ORIGIN: "http://localhost:3011",
  };
  await applyMigrations(env.DB);
  const mails: Mail[] = [];
  let ipCounter = 0;
  const app = createApp({
    auth: {
      mailer: () => async (mail) => {
        mails.push(mail);
      },
      legacy: () => options.legacy ?? null,
    },
    resolveUser: options.testUsers === false ? undefined : testResolver,
  });

  /**
   * 操作を1つ呼ぶ。
   *
   * @param op 操作の名前（例："updateMySettings"）
   * @param body 引数（JSON にして送る）
   * @param as 呼んだ人。文字列なら x-test-user の ID、{ admin: true } なら管理者、{ cookie } ならログインの印
   * @returns 状態番号と、結果の JSON
   */
  async function call<T = unknown>(
    op: string,
    body: unknown = {},
    as?: string | { id: string; admin: true } | { cookie: string },
  ): Promise<{ status: number; json: T }> {
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (typeof as === "string") headers["x-test-user"] = as;
    else if (as && "cookie" in as) headers.cookie = as.cookie;
    else if (as) {
      headers["x-test-user"] = as.id;
      headers["x-test-admin"] = "1";
    }
    const res = await app.request(
      `/v1/${op}`,
      { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) },
      env,
    );
    return { status: res.status, json: (await res.json()) as T };
  }

  /**
   * ログインのしくみの入口（/auth/…）を呼ぶ。画面のサイト（TEST_ORIGIN）から送ったことにする。
   *
   * @param path 入口（例："/sign-up/email"）
   * @param body 本文（省略なら GET）
   * @param cookie ログインの印（あれば）
   * @param ip 送り元の IP（回数の制限のテストで、同じ送り元から何回も送るときに指定する）
   * @returns 状態番号・結果の JSON・新しく渡された cookie（「名前=値; 名前=値」の形にまとめたもの）
   */
  async function auth<T = Record<string, unknown>>(
    path: string,
    body?: unknown,
    cookie?: string,
    ip?: string,
  ): Promise<{ status: number; json: T; cookie: string }> {
    // 送り元の IP（回数の制限に使う）。ふだんは呼ぶたびに変えて、回数の制限に引っかからないようにする
    const headers: Record<string, string> = { origin: TEST_ORIGIN, "cf-connecting-ip": ip ?? `10.0.0.${(ipCounter++ % 250) + 1}` };
    if (body !== undefined) headers["content-type"] = "application/json";
    if (cookie) headers.cookie = cookie;
    const res = await app.request(
      `/auth${path}`,
      { method: body === undefined ? "GET" : "POST", headers, body: body === undefined ? undefined : JSON.stringify(body) },
      env,
    );
    const setCookies = res.headers.getSetCookie().map((c) => c.split(";")[0]);
    const text = await res.text();
    return { status: res.status, json: (text ? JSON.parse(text) : null) as T, cookie: setCookies.join("; ") };
  }

  /** いちばん新しいメールから、6けたの確認コードを取り出す */
  function lastOtp(to: string): string {
    const mail = [...mails].reverse().find((m) => m.to === to);
    const code = mail?.text.match(/確認コード：(\d{6})/)?.[1];
    if (!code) throw new Error(`${to} への確認コードのメールがありません`);
    return code;
  }

  return { app, env, db: env.DB, call, auth, mails, lastOtp, dispose: () => mf.dispose() };
}
