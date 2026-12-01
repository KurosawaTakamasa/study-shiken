/*
  ================================================================
  API の結合テストの道具（Cloudflare 移行の CF-2）
  ================================================================
  結合テスト ＝ API の操作を、本物と同じ D1（SQLite）に対して動かし、表に書かれた中身まで確かめるテストです。
  今の AWS では、自分専用の AWS の環境（sandbox）を立ててから流していましたが、
  D1 は手元で本物と同じものが動くので、ネットにつながずに数秒で流せます。

  ■ しくみ
    - wrangler の getPlatformProxy … wrangler.jsonc の設定どおりの env（env.DB など）を、手元の Node.js の中に作る機能。
      D1 は Miniflare（Cloudflare の手元用の再現の道具）が動かす本物の SQLite です。
      persist: false で、ファイルに残さない（テストのたびに空の DB から始める）
    - migrations/ の SQL を、番号の順に流して表を作る（本番で wrangler d1 migrations apply が流すのと同じファイル）
    - createApp に「テスト用の、呼んだ人を割り出す関数」を渡して API を作る。
      リクエストの見出し x-test-user の値を「呼んだ人の ID」とみなします。
      この見出しを読むのはこのファイルだけで、本番の入口（src/index.ts）はこの関数を使いません
      （本番で、見出しを書くだけで他人になれる、ということは起きない）。
*/

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { getPlatformProxy } from "wrangler";

import { createApp } from "../src/app";
import type { Bindings } from "../src/env";
import type { UserResolver } from "../src/lib/auth";

const API_DIR = join(import.meta.dirname, "..");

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
 * @returns call … 操作を呼ぶ関数、db … 表を直接確かめるための D1、dispose … 片づけ
 */
export async function setupApi() {
  const proxy = await getPlatformProxy<Bindings>({
    configPath: join(API_DIR, "wrangler.jsonc"),
    persist: false,
  });
  const env = proxy.env;
  await applyMigrations(env.DB);
  const app = createApp(testResolver);

  /**
   * 操作を1つ呼ぶ。
   *
   * @param op 操作の名前（例："updateMySettings"）
   * @param body 引数（JSON にして送る）
   * @param as 呼んだ人の ID（省略ならゲスト）。{ admin: true } で管理者として呼ぶ
   * @returns 状態番号と、結果の JSON
   */
  async function call<T = unknown>(
    op: string,
    body: unknown = {},
    as?: string | { id: string; admin: true },
  ): Promise<{ status: number; json: T }> {
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (typeof as === "string") headers["x-test-user"] = as;
    if (typeof as === "object") {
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

  return { app, env, db: env.DB, call, dispose: () => proxy.dispose() };
}
