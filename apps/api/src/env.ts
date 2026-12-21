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
                ここでは、ログインの確認（lib/auth.ts の identify）で分かった「呼んだ人」（ゲストなら null）と、
                メールを送る関数を入れます
*/

import type { User } from "./lib/auth";
import type { Mail } from "./lib/mail";

/**
 * cloudflare.config.ts でつないだもの（D1 など）と、設定の値（text）・秘密の値（secret）。
 * 秘密の値は cf workers secrets update で入れる（コードにもログにも書かない）。手元の開発では .dev.vars（Git に入れない）に書く。
 */
export type Bindings = {
  DB: D1Database;
  /** 週1回の D1 の控えを置く R2（src/scheduled/backup.ts）。だれにも公開していない入れ物 */
  BACKUP: R2Bucket;
  /** 自分のアイコンの画像を置く R2（src/routes/avatar.ts）。公開していない入れ物。2026-12-14 */
  AVATARS: R2Bucket;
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
  /** 秘密：シェア用のトークンの署名と、カードの ID を決める鍵（今の Amplify の secret と同じ値を入れる。CF-4） */
  SHARE_TOKEN_SECRET: string;
  /** 秘密：誤り報告などを知らせる管理者のメールアドレス（個人のアドレスをリポジトリに書かないため secret。空なら送らない） */
  ADMIN_NOTICE_EMAIL?: string;
  /** 基本情報のサイトの URL（管理者へのメールに書くリンクに使う。本番は https://study-shiken.com/fe。2026-12-21 に住所の頭の下へ移した） */
  FE_ORIGIN: string;
  /** AWS AI・CLF・SAA・AIB・情報処理安全確保支援士（SC）のサイトの URL（入口のマイページの「次にやること」のリンクに使う。CF-5） */
  AIF_ORIGIN: string;
  CLF_ORIGIN: string;
  SAA_ORIGIN: string;
  AIB_ORIGIN: string;
  SC_ORIGIN: string;
  /** G検定のサイトの URL（2026-12-13 の GK-4。本番は https://study-shiken.com/gkentei） */
  GK_ORIGIN: string;
  /** Python 3 実践試験のサイトの URL（2026-12-15 の PY-4。本番は https://study-shiken.com/python-jissen） */
  PYJ_ORIGIN: string;
  /** AWS デベロッパー アソシエイトのサイトの URL（2026-12-21。本番は https://study-shiken.com/dva。docs/spec/25-aws-dva.md） */
  DVA_ORIGIN: string;
  /** X に「今日の1問」を自動で投稿するか（"true" のときだけ。切り替え〈CF-10〉までは今の AWS が投稿するので "false"。CF-7） */
  SNS_POST_ENABLED?: string;
  /** 秘密：X の API の4つの鍵（自動で投稿するときだけ要る。CF-7） */
  X_API_KEY?: string;
  X_API_SECRET?: string;
  X_ACCESS_TOKEN?: string;
  X_ACCESS_TOKEN_SECRET?: string;
};

export type AppEnv = {
  Bindings: Bindings;
  Variables: {
    user: User | null;
    /**
     * メールを1通送る（管理者へのお知らせなど。app.ts で用意する）。
     * 本番では応答を返したあとに送り（waitUntil）、送れなくても例外を投げずにログにだけ残す。
     * 操作の本体（誤り報告の保存など）は、メールが送れなくても成功にするため。
     */
    sendMailSafely: (mail: Mail) => Promise<void>;
  };
};
