import { smeRoutes } from "./routes/sme";
/*
  ================================================================
  API の組み立て（Cloudflare 移行の CF-2・CF-3）
  ================================================================
  Hono（Workers でよく使われる、小さな Web の枠組み）で、操作の入口（ルート）を1つにまとめます。

  ■ 入口の形
    POST /v1/<操作の名前>   … 引数は JSON の本文、結果も JSON（例：POST /v1/updateMySettings）
    GET・POST /auth/*       … ログインのしくみ（Better Auth）の入口（登録・ログイン・確認コード など。src/auth/index.ts）
    GET  /health            … 動いているかの確認だけ（記録には触れない）
    操作の名前は、今の AppSync の操作の名前（apps/fe/amplify/data/resource.ts）と同じにします。
    画面の書き直し（CF-6）で、client.mutations.updateMySettings({ … }) を api("updateMySettings", { … }) のように
    1対1で置きかえられるようにするためです。
    /v1 の「v1」は版の番号です。いつか形を大きく変えるときに、/v2 を並べて動かせるように付けています。

  ■ エラーの返し方（lib/errors.ts）
    画面に見せてよいエラー（ApiError）は { error: 文言 } と状態番号で返し、
    思いがけないエラーは中身を見せずに 500 で返します。

  createApp は、ログインのしくみの部品（メールの送り方など）を受け取って API を作ります。
  本番の入口は src/index.ts、テストは tests/helpers.ts が、それぞれの部品を渡して作ります。
*/

import { Hono } from "hono";

import { type Auth, type AuthDeps, createAuth } from "./auth";
import type { AppEnv, Bindings } from "./env";
import { identify, sessionResolver, type UserResolver } from "./lib/auth";
import { ApiError } from "./lib/errors";
import { accountRoutes } from "./routes/account";
import { aifRoutes } from "./routes/aif-exam";
import { avatarRoutes } from "./routes/avatar";
import { certRoutes } from "./routes/cert-exam";
import { examDateRoutes } from "./routes/exam-dates";
import { feExamRoutes } from "./routes/fe-exam";
import { feFeedbackRoutes } from "./routes/fe-feedback";
import { feMypageRoutes } from "./routes/fe-mypage";
import { feShareRoutes } from "./routes/fe-share";
import { feSingleRoutes } from "./routes/fe-single";
import { kyotsuRoutes } from "./routes/kyotsu";
import { portalRoutes } from "./routes/portal";
import { settingsRoutes } from "./routes/settings";
import { studyDiaryRoutes } from "./routes/study-diary";

/** createApp が受け取る部品 */
export type AppDeps = {
  /** ログインのしくみの部品（メールの送り方・Cognito の確かめ方） */
  auth: AuthDeps;
  /**
   * 呼んだ人の割り出し方。省略すると、Better Auth のログインの印で割り出す（本番はこれ）。
   * テストで「A さんとして呼ぶ」を簡単にするときだけ差しかえる（tests/helpers.ts）
   */
  resolveUser?: UserResolver;
};

/**
 * API を組み立てる。
 *
 * @param deps ログインのしくみの部品など
 * @returns Hono のアプリ（app.fetch(リクエスト, env) で動く）
 */
export function createApp(deps: AppDeps) {
  /*
    Better Auth は env（D1・秘密の値）がないと作れず、env はリクエストのときに初めて分かります。
    リクエストのたびに作り直すのはむだなので、同じ env には同じものを使い回します。
    WeakMap ＝ 鍵（ここでは env）が要らなくなったら、中身も一緒に片づけられる対応表。
  */
  const cache = new WeakMap<Bindings, Auth>();
  const authFor = (env: Bindings): Auth => {
    let auth = cache.get(env);
    if (!auth) {
      auth = createAuth(env, deps.auth);
      cache.set(env, auth);
    }
    return auth;
  };

  const app = new Hono<AppEnv>();

  app.get("/health", (c) => c.json({ ok: true }));

  // ログインのしくみ。Better Auth が自分で入口を振り分ける
  app.on(["GET", "POST"], "/auth/*", (c) => authFor(c.env).handler(c.req.raw));

  // 操作の前に、呼んだ人を割り出しておく（ゲストなら null）
  app.use("/v1/*", identify(deps.resolveUser ?? sessionResolver(authFor)));

  /*
    メールを送る関数を用意する（誤り報告の、管理者へのお知らせなど。env.ts の sendMailSafely の説明）。
    送れなくても例外は投げず、ログには失敗したことだけを書く（宛先や本文は書かない）。
    waitUntil があれば（本番）応答を待たせずに送り、なければ（テスト）送り終わるまで待つ。
  */
  app.use("/v1/*", async (c, next) => {
    c.set("sendMailSafely", async (mail) => {
      const sending = (async () => {
        try {
          await deps.auth.mailer(c.env)(mail);
        } catch (e) {
          console.warn("メールを送れませんでした", (e as Error).name);
        }
      })();
      if (deps.auth.waitUntil) deps.auth.waitUntil(sending);
      else await sending;
    });
    await next();
  });

  // 操作（試験ごと・機能ごとのファイルに分ける。CF-4・CF-5 で足していく）
  app.route("/v1", settingsRoutes);
  app.route("/v1", accountRoutes);
  // 基本情報（CF-4）
  app.route("/v1", feExamRoutes);
  app.route("/v1", feSingleRoutes);
  app.route("/v1", feMypageRoutes);
  app.route("/v1", feFeedbackRoutes);
  app.route("/v1", feShareRoutes);
  app.route("/v1", studyDiaryRoutes);
  // AWS AI・AWS 認定（CLF・SAA）・入口のマイページ（CF-5）
  app.route("/v1", aifRoutes);
  app.route("/v1", certRoutes);
  app.route("/v1", portalRoutes);
  // 入口のマイページの、試験ごとの受験日（2026-12-14）
  app.route("/v1", examDateRoutes);
  // 入口のマイページの、自分のアイコンの画像（2026-12-14）
  app.route("/v1", avatarRoutes);
  // 共通テスト（情報Ⅰ・生物）の記録をアカウントに保存する・読み込む（G-6）
  app.route("/v1", kyotsuRoutes);
  app.route("/v1", smeRoutes);

  // 知らない操作の名前は 404
  app.notFound((c) => c.json({ error: "その操作はありません" }, 404));

  app.onError((err, c) => {
    if (err instanceof ApiError) return c.json({ error: err.message }, err.status);
    // 思いがけないエラー：中身（SQL・表の名前など）は返さず、ログにも名前だけを残す（利用者の情報を書かない）
    console.error("API で思いがけないエラーが起きました", err.name);
    /*
      手元の開発（MAIL_MODE=log）と dev（workers.dev の URL）のときだけ、原因を探せるように中身もログに出す。
      本番（study-shiken.com）では出さない（利用者の情報がまじるおそれがあるため）
    */
    if (c.env.MAIL_MODE === "log" || c.env.AUTH_BASE_URL.includes(".workers.dev")) console.error(err.message, err.stack);
    return c.json({ error: "サーバーで問題が起きました。時間をおいてもう一度お試しください" }, 500);
  });

  return app;
}
