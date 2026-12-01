/*
  ================================================================
  API の Worker が受け取る「環境」の型（Cloudflare 移行の CF-2）
  ================================================================
  Workers では、データベースや秘密の値は、プログラムの中の変数（import）ではなく、
  リクエストのたびに渡される env（環境）から使います。env.DB のように書きます。
  何が入るかは wrangler.jsonc に書いた設定で決まります（d1_databases の binding: "DB" → env.DB）。

  AppEnv は、Hono（この API で使う小さな Web の枠組み）に「env と、途中で覚えておく値の型」を教えるための型です。
    Bindings … env の中身
    Variables … 1つのリクエストを処理する間だけ覚えておく値（c.set・c.get で使う）。
                ここでは、ログインの確認（lib/auth.ts の identify）で分かった「呼んだ人」を入れます（ゲストなら null）
*/

import type { User } from "./lib/auth";

/** wrangler.jsonc でつないだもの（D1 など）。秘密の値は CF-7 で足す */
export type Bindings = {
  DB: D1Database;
};

export type AppEnv = {
  Bindings: Bindings;
  Variables: { user: User | null };
};
