/*
  ================================================================
  API の Worker（study-shiken-api）の設定（Cloudflare 移行の CF-2・CF-3。2026-12-02 に cf の形へ）
  ================================================================
  Cloudflare の新しいコマンド cf（cf dev・cf deploy・cf d1 migrations apply など）が読む設定です。
  開発者の指示（2026-12-02）で、コマンドは wrangler ではなく cf を使います。
  以前の wrangler.jsonc から cf migrate で作り、説明を足しました（wrangler.jsonc は消しました）。

    entrypoint      … Worker の入口のプログラム（src/index.ts）
    nodejs_compat   … Node.js の標準の機能（node:crypto など）を Workers の中で使えるようにする指定。
                      今の Lambda から持ってくる処理（apps/fe/shared・packages/*-core）がそのまま動くように付けます
    workersDev: false … インターネットから直接呼べる URL（*.workers.dev）を作らない指定。
                      この API は、画面の Worker から Service Binding（Worker どうしを、インターネットを
                      通さずに直接つなぐしくみ）でだけ呼ばれます。外に口がなければ、知らない人が
                      API を直接たたいて回数の制限などをすり抜ける、ということもできません。
    env             … プログラムから env.〜 で使うもの（意味は src/env.ts）
      bindings.text   … 秘密ではない設定の値。手元と本番の値は、下の mode で切りかえる
      bindings.secret … 秘密の値（ログインの印の鍵・SES の鍵・シェアの鍵・管理者のメールアドレス）。ここには値を書かず、「要る」とだけ宣言する。
                        本番の値は開発者が cf workers secrets update で入れる（CF-7）。
                        手元では、Git に入れないファイル .dev.vars に書く（見本は dev.vars.example）
      bindings.d1     … D1（Cloudflare の SQLite のデータベース）。表の作り方は migrations/ の SQL で、
                        cf d1 migrations apply が順に流す（migrations/ はこのコマンドのもとからの置き場所）。
                        手元では npm run db:migrate:local で表を作る。
                        本番用・dev 用の D1 は CF-8 で作り、そのときに本物の id に替える（id は秘密ではない）

  Cognito から移すための値（COGNITO_USER_POOL_ID・COGNITO_CLIENT_ID・LEGACY_MIGRATION_UNTIL）は、
  切り替え（CF-10）の日が決まったときに足します。それまでは Cognito から移す処理は動きません。
*/

import { bindings, defineConfig, triggers } from "cf/config";

/** 手元の D1 の仮の ID（package.json の db:migrate:local と同じ値） */
const LOCAL_D1_ID = "00000000-0000-4000-8000-000000000001";

/** 画面のサイト（ログインなどの書き込みを受け付ける相手）。本番 */
const PRODUCTION_ORIGINS = [
  "https://study-shiken.com",
  "https://fe.study-shiken.com",
  "https://aif.study-shiken.com",
  "https://joho1.study-shiken.com",
  "https://bio.study-shiken.com",
  "https://clf.study-shiken.com",
  "https://saa.study-shiken.com",
];
/** 手元の開発の画面のサイト（各アプリの npm run dev のポート） */
const LOCAL_ORIGINS = [3000, 3001, 3002, 3003, 3004, 3005, 3006].map((port) => `http://localhost:${port}`);

/*
  mode（モード）で、手元と本番の値を切りかえる。cf dev は "development"、cf deploy は "production" で動く。
  手元（development）だけ、URL を localhost にし、cookie を共有する範囲を決めず、メールは送らずにログに出す（MAIL_MODE=log）。
  dev の環境（CF-8）のモードは、そのときに足す。
*/
export default defineConfig(({ mode }) => {
  const local = mode === "development";
  return {
    worker: {
      name: "study-shiken-api",
      compatibilityDate: "2026-11-01",
      compatibilityFlags: ["nodejs_compat"],
      entrypoint: "src/index.ts",
      workersDev: false,
      observability: { enabled: true },
      /*
        定期実行（Cron Trigger）。時刻は UTC で書く（日本の時刻の9時間前）。何をするかは src/scheduled/index.ts
          "30 22 * * *" … 日本の 7:30。X に「今日の1問」を投稿する
          "0 18 * * *"  … 日本の 3:00。期限を過ぎたシェアのカードを消す
      */
      triggers: [triggers.scheduled({ schedule: "30 22 * * *" }), triggers.scheduled({ schedule: "0 18 * * *" })],
      env: {
        AUTH_BASE_URL: bindings.text(local ? "http://localhost:8787" : "https://study-shiken.com"),
        TRUSTED_ORIGINS: bindings.text((local ? LOCAL_ORIGINS : PRODUCTION_ORIGINS).join(",")),
        COOKIE_DOMAIN: bindings.text(local ? "" : ".study-shiken.com"),
        MAIL_MODE: bindings.text(local ? "log" : "ses"),
        BETTER_AUTH_SECRET: bindings.secret(),
        SES_ACCESS_KEY_ID: bindings.secret(),
        SES_SECRET_ACCESS_KEY: bindings.secret(),
        SHARE_TOKEN_SECRET: bindings.secret(),
        ADMIN_NOTICE_EMAIL: bindings.secret(),
        FE_ORIGIN: bindings.text(local ? "http://localhost:3000" : "https://fe.study-shiken.com"),
        // CLF・SAA の画面はまだない（AWS-8）。手元のポートは、作るときに決めた番号に合わせる
        AIF_ORIGIN: bindings.text(local ? "http://localhost:3001" : "https://aif.study-shiken.com"),
        CLF_ORIGIN: bindings.text(local ? "http://localhost:3005" : "https://clf.study-shiken.com"),
        SAA_ORIGIN: bindings.text(local ? "http://localhost:3006" : "https://saa.study-shiken.com"),
        /*
          X への自動の投稿（src/scheduled/sns-daily-post.ts）。切り替え（CF-10）までは今の AWS の Lambda が毎朝投稿しているので、
          ここも投稿すると同じ問題が2回投稿される。切り替えの日に、AWS の投稿を止めてから "true" にする
        */
        SNS_POST_ENABLED: bindings.text("false"),
        X_API_KEY: bindings.secret(),
        X_API_SECRET: bindings.secret(),
        X_ACCESS_TOKEN: bindings.secret(),
        X_ACCESS_TOKEN_SECRET: bindings.secret(),
        // id は手元だけの仮の値（cf d1 migrations apply が id を求めるため）。本番用の D1 を作る CF-8 で本物に替える
        DB: bindings.d1({ name: "study-shiken", id: LOCAL_D1_ID }),
      },
    },
  };
});
