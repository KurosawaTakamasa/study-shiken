/*
  ================================================================
  Search Console に sitemap を送るための「合い鍵」を作って、GitHub の Secrets に入れる（最初に1回だけ手で動かす）
  ================================================================
  CI（scripts/seo-notify.mjs）は、Search Console のオーナー本人の許可で sitemap を送る。
  その許可を、このスクリプトで一度だけもらう。

  ■ 使い方（開発者の Mac で）
    node scripts/gsc-oauth-setup.mjs ~/Downloads/client_secret_xxxx.json
      引数は、Google Cloud で作った「OAuth クライアント ID（デスクトップ アプリ）」の JSON。
      1. ブラウザが開くので、Search Console のオーナーのアカウントを選んで「許可」を押す
      2. 合い鍵（refresh token）を受け取り、gh secret set で GitHub の Secrets（GSC_OAUTH_JSON）に入れる
      3. 試しに Search Console のサイト一覧を読み、使えるかを確かめる

  ■ 安全のための作り
    - 合い鍵は画面にもファイルにも出さない。gh に標準入力で渡すだけ。
    - 受け取り口（小さな Web サーバー）は 127.0.0.1（この Mac の中）だけで開き、1回受け取ったら閉じる。
    - state（毎回ちがう合言葉）で、ほかのページからのにせの返事を断る。
    - PKCE（毎回ちがう秘密の文字を作り、そのハッシュだけを先に送るしくみ）で、
      途中で code を盗まれても使えないようにする。
    - 終わったら、ダウンロードした JSON は消してよい（Secrets に中身が入っているため）。
*/

import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { spawn, spawnSync } from "node:child_process";

/** Search Console の読み書きの権限（sitemap を送るのに要る） */
const SCOPE = "https://www.googleapis.com/auth/webmasters";

/**
 * ブラウザから戻ってくる code を、この Mac の中の小さなサーバーで1回だけ受け取る。
 *
 * @param state 合言葉（同じものが返ってきたときだけ受け取る）
 * @returns { port, code } port はサーバーの番号、code は Promise（許可の印）
 */
function startReceiver(state) {
  let resolve, reject;
  const code = new Promise((res, rej) => ((resolve = res), (reject = rej)));
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    if (url.pathname !== "/") return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    if (url.searchParams.get("state") !== state || !url.searchParams.get("code")) {
      res.end("うまくいきませんでした。ターミナルを見てください。");
      reject(new Error(`許可をもらえませんでした：${url.searchParams.get("error") ?? "合言葉がちがいます"}`));
    } else {
      res.end("受け取りました。このタブは閉じてかまいません。");
      resolve(url.searchParams.get("code"));
    }
    server.close();
  });
  // port 0 ＝ 空いている番号を OS に選んでもらう
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ port: server.address().port, code })));
}

/** 秘密の値を、画面に出さずに GitHub の Secrets に入れる（gh に標準入力で渡す） */
function saveSecret(value) {
  return new Promise((ok, ng) => {
    const gh = spawn("gh", ["secret", "set", "GSC_OAUTH_JSON"], { stdio: ["pipe", "inherit", "inherit"] });
    gh.on("close", (status) => (status === 0 ? ok() : ng(new Error("gh secret set に失敗しました"))));
    gh.stdin.end(value);
  });
}

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("使い方：node scripts/gsc-oauth-setup.mjs <OAuth クライアントの JSON>");
  // ダウンロードした JSON は { "installed": { client_id, client_secret, ... } } の形
  const { client_id, client_secret } = JSON.parse(readFileSync(file, "utf8")).installed ?? {};
  if (!client_id || !client_secret) throw new Error("デスクトップ アプリの OAuth クライアントの JSON ではありません");

  const state = randomBytes(16).toString("hex");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const { port, code } = await startReceiver(state);
  const redirectUri = `http://127.0.0.1:${port}`;

  const authUrl =
    "https://accounts.google.com/o/oauth2/v2/auth?" +
    new URLSearchParams({
      client_id,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: SCOPE,
      access_type: "offline", // 合い鍵（refresh token）も出してもらう
      prompt: "consent", // 前に許可していても、合い鍵を出し直してもらう
      state,
      code_challenge: challenge,
      code_challenge_method: "S256",
    });
  console.log("ブラウザで、Search Console のオーナーのアカウントを選んで「許可」を押してください。");
  spawnSync("open", [authUrl]);

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: await code,
      client_id,
      client_secret,
      redirect_uri: redirectUri,
      code_verifier: verifier,
    }),
  });
  if (!response.ok) throw new Error(`合い鍵をもらえませんでした：${response.status}`);
  const tokens = await response.json();
  if (!tokens.refresh_token) throw new Error("合い鍵（refresh_token）が返ってきませんでした");

  // 試しに、Search Console のサイト一覧を読む（中身は出さず、数だけ出す）
  const sites = await fetch("https://www.googleapis.com/webmasters/v3/sites", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  const count = sites.ok ? ((await sites.json()).siteEntry ?? []).length : 0;
  console.log(`Search Console のサイト一覧：${sites.status}（${count} 件）`);
  if (!sites.ok) throw new Error("Search Console を読めませんでした（API が有効か、アカウントがオーナーか確かめてください）");

  await saveSecret(JSON.stringify({ client_id, client_secret, refresh_token: tokens.refresh_token }));
  console.log("GitHub の Secrets に GSC_OAUTH_JSON を入れました。ダウンロードした JSON は消してかまいません。");
}

main().catch((e) => {
  // 秘密の値が出ないように、エラーの文だけを出す
  console.error(e instanceof Error ? e.message : "失敗しました");
  process.exit(1);
});
