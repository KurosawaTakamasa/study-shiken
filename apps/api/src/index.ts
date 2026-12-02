/*
  ================================================================
  API の Worker の入口（Cloudflare 移行の CF-2・CF-3）
  ================================================================
  cloudflare.config.ts の entrypoint で指定しているファイルです。Cloudflare は、リクエストが来るたびに、
  ここで export default したものの fetch(リクエスト, env) を呼びます。Hono のアプリは、そのまま fetch を持っています。

  ここで、本番・dev で使う部品を決めます。
    メール … env.MAIL_MODE が "ses" なら SES で送る。"log" は手元の開発（cf dev）だけ（.dev.vars に書く）
    Cognito … ユーザープールの ID とクライアントの ID があれば、初回ログインのときに今の Cognito で確かめて移す
    waitUntil … 応答を返したあとも、メールの送信を続けさせる（cloudflare:workers の機能。テストでは使わない）
    定期実行 … X への「今日の1問」の投稿と、シェアのカードの片付け（src/scheduled。CF-7）
*/

import { waitUntil } from "cloudflare:workers";

import { createApp } from "./app";
import type { Bindings } from "./env";
import { cognitoSrpVerifier } from "./lib/cognito-srp";
import { logMailer, sesMailer, type Mailer } from "./lib/mail";
import { runScheduled } from "./scheduled";

/**
 * env の MAIL_MODE で、メールの送り方を決める（ログインの確認コードと、定期実行の開発者への知らせで使う）。
 *
 * @param env Worker の env
 */
function mailerFor(env: Bindings): Mailer {
  if (env.MAIL_MODE === "log") return logMailer;
  if (!env.SES_ACCESS_KEY_ID || !env.SES_SECRET_ACCESS_KEY) {
    /*
      鍵がないときは、メールを送ろうとしたときにだけエラーにする。
      ここ（どの呼び出しでも、ログインのしくみを作るときに通る）でエラーにすると、問題の読み込みなど
      メールと関係のない呼び出しまで全部止まってしまうため（2026-12-02 の本番の準備で起きた）
    */
    return async () => {
      throw new Error("SES の鍵が設定されていません（cf workers secrets update SES_ACCESS_KEY_ID など）");
    };
  }
  return sesMailer(env.SES_ACCESS_KEY_ID, env.SES_SECRET_ACCESS_KEY);
}

const app = createApp({
  auth: {
    mailer: mailerFor,
    legacy: (env) =>
      env.COGNITO_USER_POOL_ID && env.COGNITO_CLIENT_ID
        ? cognitoSrpVerifier(env.COGNITO_USER_POOL_ID, env.COGNITO_CLIENT_ID)
        : null,
    waitUntil,
  },
});

/*
  Worker の入口。fetch（リクエストが来たとき）は Hono のアプリに、scheduled（定期実行の時刻になったとき。
  cloudflare.config.ts の triggers）は src/scheduled/index.ts に任せる。
  ctx.waitUntil ＝ 返事をしたあとも、渡した仕事が終わるまで Worker を止めないでもらう指定
*/
export default {
  fetch: app.fetch,
  scheduled(controller: ScheduledController, env: Bindings, ctx: ExecutionContext) {
    ctx.waitUntil(runScheduled(controller.cron, env, { mailer: mailerFor(env) }));
  },
} satisfies ExportedHandler<Bindings>;
