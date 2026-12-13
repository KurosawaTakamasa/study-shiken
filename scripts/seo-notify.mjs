/*
  ================================================================
  本番に出したあとに、検索エンジンへ「ページが変わった」と知らせる（CI の「出す」の最後で動く）
  ================================================================
  2026-12-13 に、それまで手でやっていた2つの作業を自動にしました。

    1. IndexNow … Bing・Yandex などに、sitemap.xml に載っている URL をすべて送る。
                   （手で動かすときの apps/fe/scripts/indexnow.ts と同じ送り方。鍵も同じ）
    2. Search Console … Google に sitemap.xml を送り直す（Search Console API の sitemaps.submit）。
                   Google は IndexNow を受け付けていないので、Google にはこちらで知らせる。

  ■ 使い方
    node scripts/seo-notify.mjs '["fe","aif"]'
      引数は、出したアプリの一覧（CI の test.yml の changes が作る JSON と同じ形）。
      一覧にあるアプリのサイトにだけ知らせる。変わっていないサイトまで毎回送ると、
      検索エンジンに「何度も同じものを送ってくる」と見られるおそれがあるため。

  ■ 秘密の値（GitHub の Secrets に、開発者が入れる）
    GSC_SERVICE_ACCOUNT_JSON … Google Cloud のサービスアカウント（人ではなくプログラム用のアカウント）の鍵の JSON の中身。
      このアカウントを Search Console の「設定 → ユーザーと権限」でオーナーに足しておく必要がある
      （sitemap を送るのはオーナーだけができるため）。
      この値がないときは、Search Console への送信だけを飛ばす（IndexNow は送る）。
      鍵が漏れると、他人が Search Console を操作できてしまう。Git・ログには決して出さない。

  ■ 新しいライブラリを使わない理由
    Google の公式ライブラリ（googleapis）は大きく、CI で入れる時間がかかる。
    ここで要るのは「鍵で署名して、通行証（アクセストークン）をもらい、1回 PUT する」だけなので、
    Node に入っている crypto（署名）と fetch（通信）で書いている。
*/

import { createSign } from "node:crypto";

/** アプリの名前 → サイトの頭の URL。ここにないアプリ（まだ公開していない gk など）には知らせない */
const ORIGINS = {
  portal: "https://study-shiken.com",
  fe: "https://fe.study-shiken.com",
  aif: "https://aif.study-shiken.com",
  joho1: "https://joho1.study-shiken.com",
  bio: "https://bio.study-shiken.com",
  clf: "https://clf.study-shiken.com",
  saa: "https://saa.study-shiken.com",
  aib: "https://aib.study-shiken.com",
  sc: "https://sc.study-shiken.com",
};

/** IndexNow の鍵（apps/fe/scripts/indexnow.ts と、各アプリの public/<鍵>.txt と同じ。公開してよい値） */
const INDEXNOW_KEY = "f423444a1372db4512438db7b12deb17";

/**
 * Search Console のプロパティの名前。
 * 「ドメイン プロパティ」（study-shiken.com とその下のすべてのサブドメインをまとめたもの）なので、
 * 頭に sc-domain: が付く。9サイトの sitemap は、すべてこの1つのプロパティに送る。
 */
const GSC_PROPERTY = "sc-domain:study-shiken.com";

/**
 * 1つのサイトの sitemap.xml の URL を、IndexNow に送る。
 *
 * @param origin サイトの頭の URL
 * @returns 成功したら true
 */
async function sendIndexNow(origin) {
  const sitemap = await (await fetch(`${origin}/sitemap.xml`)).text();
  // <loc>〜</loc> の中の URL を集める（このサイトの sitemap は1つのファイルだけ）
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (urls.length === 0) {
    console.error(`${origin}：sitemap.xml に URL がありません`);
    return false;
  }
  const host = new URL(origin).host;
  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `${origin}/${INDEXNOW_KEY}.txt`, urlList: urls }),
  });
  // 200 ＝ 受け付けた、202 ＝ 受け付けた（鍵の確かめはこれから）。それ以外は失敗
  console.log(`IndexNow ${host}：${urls.length} 件：${response.status}`);
  return response.status === 200 || response.status === 202;
}

/** 文字やバイト列を、URL に使える形の base64（JWT の決まり）にする */
function base64url(input) {
  return Buffer.from(input).toString("base64url");
}

/**
 * サービスアカウントの鍵で、Google の通行証（アクセストークン。1時間使える）をもらう。
 *
 * しくみ（OAuth 2.0 の「JWT ベアラー」という方式）：
 *   1. 「だれが・何の権限を・いつまで」を書いた JSON（JWT ＝ 署名つきの小さな証明書）を作る
 *   2. それを鍵（秘密鍵）で署名する。Google は公開鍵で確かめるので、鍵そのものは送らない
 *   3. Google の窓口に送ると、通行証が返ってくる
 *
 * @param account 鍵の JSON（client_email と private_key を使う）
 * @returns アクセストークン
 */
async function getAccessToken(account) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({
      iss: account.client_email,
      // webmasters ＝ Search Console の読み書きの権限（sitemap を送るには読むだけの権限では足りない）
      scope: "https://www.googleapis.com/auth/webmasters",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 600, // 10分だけ有効（すぐ使うので短くする）
    }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  const signature = signer.sign(account.private_key, "base64url");

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claims}.${signature}`,
    }),
  });
  if (!response.ok) throw new Error(`通行証をもらえませんでした：${response.status} ${await response.text()}`);
  return (await response.json()).access_token;
}

/**
 * 1つのサイトの sitemap.xml を、Search Console に送り直す。
 *
 * @param origin サイトの頭の URL
 * @param token  アクセストークン
 * @returns 成功したら true
 */
async function sendSitemap(origin, token) {
  const sitemapUrl = `${origin}/sitemap.xml`;
  // プロパティの名前と sitemap の URL は、どちらも URL の中に入れるので、記号を %xx の形に直す
  const endpoint =
    "https://www.googleapis.com/webmasters/v3/sites/" +
    `${encodeURIComponent(GSC_PROPERTY)}/sitemaps/${encodeURIComponent(sitemapUrl)}`;
  const response = await fetch(endpoint, { method: "PUT", headers: { Authorization: `Bearer ${token}` } });
  // 成功すると 200 で、中身は空
  console.log(`Search Console ${sitemapUrl}：${response.status}`);
  if (!response.ok) console.error(await response.text());
  return response.ok;
}

/** コマンドとして動かしたときの処理 */
async function main() {
  const apps = JSON.parse(process.argv[2] ?? "[]");
  const origins = apps.filter((app) => ORIGINS[app]).map((app) => ORIGINS[app]);
  if (origins.length === 0) {
    console.log("知らせるサイトはありません");
    return;
  }

  // 1つのサイトで失敗しても、ほかのサイトには送る。失敗があれば、最後に失敗として終わる
  let ok = true;
  for (const origin of origins) ok = (await sendIndexNow(origin)) && ok;

  const json = process.env.GSC_SERVICE_ACCOUNT_JSON;
  if (!json) {
    console.log("GSC_SERVICE_ACCOUNT_JSON がないので、Search Console への送信は飛ばします");
  } else {
    const token = await getAccessToken(JSON.parse(json));
    for (const origin of origins) ok = (await sendSitemap(origin, token)) && ok;
  }

  if (!ok) process.exit(1);
}

main().catch((e) => {
  // 鍵の中身が出ないように、エラーの文だけを出す
  console.error(e instanceof Error ? e.message : "失敗しました");
  process.exit(1);
});
