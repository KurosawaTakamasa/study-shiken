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
*/

import { waitUntil } from "cloudflare:workers";

import { createApp } from "./app";
import { cognitoSrpVerifier } from "./lib/cognito-srp";
import { logMailer, sesMailer } from "./lib/mail";

export default createApp({
  auth: {
    mailer: (env) => {
      if (env.MAIL_MODE === "log") return logMailer;
      if (!env.SES_ACCESS_KEY_ID || !env.SES_SECRET_ACCESS_KEY) {
        throw new Error("SES の鍵が設定されていません（cf workers secrets update SES_ACCESS_KEY_ID など）");
      }
      return sesMailer(env.SES_ACCESS_KEY_ID, env.SES_SECRET_ACCESS_KEY);
    },
    legacy: (env) =>
      env.COGNITO_USER_POOL_ID && env.COGNITO_CLIENT_ID
        ? cognitoSrpVerifier(env.COGNITO_USER_POOL_ID, env.COGNITO_CLIENT_ID)
        : null,
    waitUntil,
  },
});
