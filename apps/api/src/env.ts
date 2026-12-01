/*
  ================================================================
  API の Worker が受け取る「環境」の型（Cloudflare 移行の CF-2）
  ================================================================
  Workers では、データベースや秘密の値は、プログラムの中の変数（import）ではなく、
  リクエストのたびに渡される env（環境）から使います。env.DB のように書きます。
  何が入るかは cloudflare.config.ts に書いた設定で決まります（env の DB: bindings.d1(…) → env.DB）。

  AppEnv は、Hono（この API で使う小さな Web の枠組み）に「env と、途中で覚えておく値の型」を教えるための型です。
    Bindings … env の中身
    Variables … 1つのリクエストを処理する間だけ覚えておく値（c.set・c.get で使う）。
                ここでは、ログインの確認（lib/auth.ts の identify）で分かった「呼んだ人」を入れます（ゲストなら null）
*/

import type { User } from "./lib/auth";

/**
 * cloudflare.config.ts でつないだもの（D1 など）と、設定の値（text）・秘密の値（secret）。
 * 秘密の値は cf workers secrets update で入れる（コードにもログにも書かない）。手元の開発では .dev.vars（Git に入れない）に書く。
 */
export type Bindings = {
  DB: D1Database;
  /** 秘密：ログインの印の署名・暗号に使う鍵（32文字以上のでたらめな文字列） */
  BETTER_AUTH_SECRET: string;
  /** ログインのしくみの基準の URL（本番は https://study-shiken.com） */
  AUTH_BASE_URL: string;
  /** ログインなどの書き込みを受け付ける画面のサイトの一覧（カンマ区切り） */
  TRUSTED_ORIGINS: string;
  /** ログインの印の cookie を共有する範囲（本番は .study-shiken.com。手元では空） */
  COOKIE_DOMAIN?: string;
  /** メールの送り方："ses"（本番・dev）か "log"（手元の開発だけ） */
  MAIL_MODE: "ses" | "log";
  /** 秘密：SES で送るための AWS の鍵（CF-7 で開発者が入れる） */
  SES_ACCESS_KEY_ID?: string;
  SES_SECRET_ACCESS_KEY?: string;
  /** 今の Cognito のユーザープールの ID とアプリのクライアントの ID（どちらも秘密ではない） */
  COGNITO_USER_POOL_ID?: string;
  COGNITO_CLIENT_ID?: string;
  /** 今の Cognito から移す期間の最後の日（"YYYY-MM-DD"。計画書の D5：切り替えから90日）。空なら移さない */
  LEGACY_MIGRATION_UNTIL?: string;
};

export type AppEnv = {
  Bindings: Bindings;
  Variables: { user: User | null };
};
