/*
  ================================================================
  本番の API の Worker を、秘密の値といっしょに出す（Cloudflare 移行の CF-10。計画書の17章・20章）
  ================================================================
  本番の API（study-shiken-api）を初めて出すときは、cloudflare.config.ts で「要る」と宣言した秘密の値
  （bindings.secret）を全部そろえて渡す必要があります（cf deploy --secrets-file）。
  このスクリプトは、値を**画面にもファイルにも残さずに**そろえて、cf deploy に渡します。
  開発者が自分で動かします（秘密の値を、ほかの人や道具に見せないため）。

  ■ 値の出どころ
    SHARE_TOKEN_SECRET・ADMIN_NOTICE_EMAIL・X_API_KEY・X_API_SECRET・X_ACCESS_TOKEN・X_ACCESS_TOKEN_SECRET
      … 今の Amplify の secret（SSM Parameter Store の /amplify/shared/<基本情報のアプリの ID>/）から読む。
        シェアの鍵は今と同じ値でないと、今までのシェアのリンクが開けなくなるため（17章）
    BETTER_AUTH_SECRET … ログインの印の鍵。新しく作るでたらめな値（今の Cognito には同じものがない）。
        2回め以降に出すときは作り直さない（作り直すと、ログインしている全員がログアウトになる）ので、--first のときだけ渡す
    SES_ACCESS_KEY_ID・SES_SECRET_ACCESS_KEY … 開発者が IAM で作った、SES で送るだけの鍵（17章）。
        環境変数で渡す（例：SES_ACCESS_KEY_ID=… SES_SECRET_ACCESS_KEY=… npx tsx …）。履歴に残したくなければ、
        `read -s` で読んでから export する

  ■ 使い方（AWS には `aws login`、Cloudflare には cf でログインしておく）
    cd apps/api && npx tsx scripts/migrate/deploy-production.ts --first   … 初めて出すとき
    cd apps/api && npx tsx scripts/migrate/deploy-production.ts           … 2回め以降（コードを直して出し直すとき。secret は送らない）

  ■ 安全のための決まり
    - 値は、持ち主だけが読める一時ファイル（0600）に書いて cf に渡し、終わったら（失敗しても）すぐ消す
    - 画面には、値の名前と「そろった・そろっていない」だけを出す
    - SES の鍵がまだなければ、仮の値（"unset"）で出して知らせる。本番の Worker は、画面のドメインをつなぐ（切り替え）まで
      だれからも呼ばれないので困らない。鍵を作ったら、切り替えの前に入れる：
        npx cf workers secrets update SES_ACCESS_KEY_ID --worker study-shiken-api（SES_SECRET_ACCESS_KEY も）
      鍵がないまま切り替えると、確認コードのメールを送れない（登録・パスワードの再設定ができない）
*/

import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { GetParametersCommand, SSMClient } from "@aws-sdk/client-ssm";

/** 基本情報のアプリ（Amplify Hosting）の ID。共有の secret の置き場所の名前に入っている */
const AMPLIFY_APP_ID = "d2qyfr6ai85ouq";
/** 今の Amplify から写す secret の名前 */
const FROM_AMPLIFY = ["SHARE_TOKEN_SECRET", "ADMIN_NOTICE_EMAIL", "X_API_KEY", "X_API_SECRET", "X_ACCESS_TOKEN", "X_ACCESS_TOKEN_SECRET"];

const { values } = parseArgs({ options: { first: { type: "boolean", default: false } } });

async function main(): Promise<void> {
  if (!values.first) {
    // 2回め以降は、Cloudflare にもう入っている secret をそのまま使う
    execFileSync("npx", ["cf", "deploy"], { stdio: "inherit" });
    return;
  }

  const secrets: Record<string, string> = {};

  // 1. 今の Amplify の secret を読む（WithDecryption ＝ 暗号を解いた値を受け取る）
  const ssm = new SSMClient({ region: "ap-northeast-1" });
  const names = FROM_AMPLIFY.map((n) => `/amplify/shared/${AMPLIFY_APP_ID}/${n}`);
  const r = await ssm.send(new GetParametersCommand({ Names: names, WithDecryption: true }));
  for (const p of r.Parameters ?? []) {
    const key = p.Name?.split("/").at(-1);
    if (key && p.Value) secrets[key] = p.Value;
  }

  // 2. ログインの印の鍵を作る（48バイトのでたらめな値 ＝ 64文字の base64）
  secrets.BETTER_AUTH_SECRET = randomBytes(48).toString("base64");

  // 3. SES の鍵（環境変数から）。なければ仮の値にして、あとで入れる
  let sesMissing = false;
  for (const key of ["SES_ACCESS_KEY_ID", "SES_SECRET_ACCESS_KEY"]) {
    const v = process.env[key];
    if (v) secrets[key] = v;
    else {
      secrets[key] = "unset";
      sesMissing = true;
    }
  }

  // そろっているかを、名前だけで表示する
  const required = [...FROM_AMPLIFY, "BETTER_AUTH_SECRET", "SES_ACCESS_KEY_ID", "SES_SECRET_ACCESS_KEY"];
  const missing = required.filter((k) => !secrets[k]);
  for (const k of required) console.log(`  ${secrets[k] ? "そろった    " : "そろっていない"} ${k}`);
  if (missing.length > 0) throw new Error(`そろっていない値があるので、出しませんでした：${missing.join("、")}`);

  // 4. 一時ファイルに書いて cf deploy に渡し、すぐ消す
  const dir = mkdtempSync(join(tmpdir(), "study-shiken-secrets-"));
  const file = join(dir, "secrets.json");
  try {
    writeFileSync(file, JSON.stringify(secrets), { mode: 0o600 });
    execFileSync("npx", ["cf", "deploy", "--secrets-file", file], { stdio: "inherit" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log("本番の API を出しました（秘密の値を書いた一時ファイルは消しました）");
  if (sesMissing) console.warn("注意：SES の鍵は仮の値です。切り替えの前に cf workers secrets update で入れてください");
}

main().catch((e: unknown) => {
  console.error((e as Error).message);
  process.exit(1);
});
