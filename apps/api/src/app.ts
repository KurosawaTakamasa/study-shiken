/*
  ================================================================
  API の組み立て（Cloudflare 移行の CF-2）
  ================================================================
  Hono（Workers でよく使われる、小さな Web の枠組み）で、操作の入口（ルート）を1つにまとめます。

  ■ 入口の形
    POST /v1/<操作の名前>   … 引数は JSON の本文、結果も JSON（例：POST /v1/updateMySettings）
    GET  /health            … 動いているかの確認だけ（記録には触れない）
    操作の名前は、今の AppSync の操作の名前（apps/fe/amplify/data/resource.ts）と同じにします。
    画面の書き直し（CF-6）で、client.mutations.updateMySettings({ … }) を api("updateMySettings", { … }) のように
    1対1で置きかえられるようにするためです。
    /v1 の「v1」は版の番号です。いつか形を大きく変えるときに、/v2 を並べて動かせるように付けています。

  ■ エラーの返し方（lib/errors.ts）
    画面に見せてよいエラー（ApiError）は { error: 文言 } と状態番号で返し、
    思いがけないエラーは中身を見せずに 500 で返します。

  createApp は「呼んだ人を割り出す関数」を受け取って API を作ります（lib/auth.ts の説明）。
  本番の入口は src/index.ts、テストは tests/helpers.ts が、それぞれの関数を渡して作ります。
*/

import { Hono } from "hono";

import type { AppEnv } from "./env";
import { identify, type UserResolver } from "./lib/auth";
import { ApiError } from "./lib/errors";
import { settingsRoutes } from "./routes/settings";

/**
 * API を組み立てる。
 *
 * @param resolveUser リクエストから、ログインしている利用者を割り出す関数
 * @returns Hono のアプリ（app.fetch(リクエスト, env) で動く）
 */
export function createApp(resolveUser: UserResolver) {
  const app = new Hono<AppEnv>();

  // どのリクエストでも、最初に呼んだ人を割り出しておく（ゲストなら null）
  app.use("*", identify(resolveUser));

  app.get("/health", (c) => c.json({ ok: true }));

  // 操作（試験ごと・機能ごとのファイルに分ける。CF-4・CF-5 で足していく）
  app.route("/v1", settingsRoutes);

  // 知らない操作の名前は 404
  app.notFound((c) => c.json({ error: "その操作はありません" }, 404));

  app.onError((err, c) => {
    if (err instanceof ApiError) return c.json({ error: err.message }, err.status);
    // 思いがけないエラー：中身（SQL・表の名前など）は返さず、ログにも名前だけを残す（利用者の情報を書かない）
    console.error("API で思いがけないエラーが起きました", err.name);
    return c.json({ error: "サーバーで問題が起きました。時間をおいてもう一度お試しください" }, 500);
  });

  return app;
}
