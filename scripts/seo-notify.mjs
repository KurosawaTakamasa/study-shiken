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
    node scripts/seo-notify.mjs all
      全部のサイトに知らせる（週に1回の見直し。.github/workflows/seo-weekly.yml。2026-12-21）。
      また、毎回はじめに、各アプリの wrangler.jsonc の住所が ORIGINS と入口の robots.txt にそろっているかを確かめる。

  ■ 秘密の値（GitHub の Secrets。scripts/gsc-oauth-setup.mjs が入れる）
    GSC_OAUTH_JSON … {"client_id", "client_secret", "refresh_token"} の JSON。
      Search Console のオーナー（開発者本人の Google アカウント）が一度だけ「許可」を押して作った
      「更新トークン（refresh token ＝ 何度でも通行証をもらえる合い鍵）」が入っている。
      この値がないときは、Search Console への送信だけを飛ばす（IndexNow は送る）。
      漏れると、他人が Search Console を操作できてしまう。Git・ログには決して出さない。

  ■ サービスアカウントを使わない理由
    はじめは「サービスアカウント（人ではなくプログラム用のアカウント）」で送るつもりだったが、
    2026-12-13 に2つのアカウントで試しても、Search Console の「ユーザーを追加」が
    「メールアドレスが見つかりませんでした」で断られた。そこで、オーナー本人の許可で送る形（OAuth）にした。

  ■ 新しいライブラリを使わない理由
    Google の公式ライブラリ（googleapis）は大きく、CI で入れる時間がかかる。
    ここで要るのは「合い鍵で通行証（アクセストークン）をもらい、1回 PUT する」だけなので、
    Node に入っている fetch（通信）で書いている。
*/

// Node に入っている道具（ファイルを読む・道をつなぐ）。登録の漏れを確かめるのに使う（下の findMissingSites）
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** アプリの名前 → サイトの頭の URL。ここにないアプリ（まだ検索に載せていないもの）には知らせない */
const ORIGINS = {
  portal: "https://study-shiken.com",
  fe: "https://study-shiken.com/fe", // 2026-12-21 に fe.study-shiken.com から移した（PM-4。鍵のファイルも /fe/ の下にある）
  aif: "https://study-shiken.com/aif",
  joho1: "https://study-shiken.com/joho1", // 2026-12-21 に移した（PM-4）
  bio: "https://study-shiken.com/bio", // 2026-12-21 に移した（PM-4）
  clf: "https://study-shiken.com/clf", // 2026-12-20 に clf.study-shiken.com から移した（住所の頭の下。鍵のファイルも /clf/ の下にある）
  saa: "https://study-shiken.com/saa",
  aib: "https://study-shiken.com/aib",
  sc: "https://study-shiken.com/sc",
  gk: "https://study-shiken.com/gkentei", // G検定（2026-12-13 に検索に載せた。GK-6）
  pyj: "https://study-shiken.com/python-jissen", // Python 3 実践試験（2026-12-15 に検索に載せた。PY-6）
  dva: "https://study-shiken.com/dva", // AWS デベロッパー アソシエイト（2026-12-21 に公開。docs/spec/25-aws-dva.md）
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

/**
 * 更新トークン（合い鍵）で、Google の通行証（アクセストークン。1時間使える）をもらう。
 *
 * しくみ（OAuth 2.0 の「refresh_token」という方式）：
 *   - 通行証は1時間で切れるので、CI では毎回、合い鍵を Google の窓口に見せて新しい通行証をもらう。
 *   - 合い鍵を作ったときに許可した権限（webmasters ＝ Search Console の読み書き）だけが使える。
 *
 * @param oauth GSC_OAUTH_JSON の中身（client_id・client_secret・refresh_token）
 * @returns アクセストークン
 */
async function getAccessToken(oauth) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: oauth.client_id,
      client_secret: oauth.client_secret,
      refresh_token: oauth.refresh_token,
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

/**
 * 登録の漏れを見つける（2026-12-21。開発者の依頼「サイトの登録も自動的に行なって下さい」）。
 * 各アプリの wrangler.jsonc の routes に書いた住所（"study-shiken.com/<住所>"）を集め、
 * 上の ORIGINS と、入口の robots.txt の一覧（apps/portal/src/app/robots.ts の MOVED_SITE_PATHS）に
 * 全部そろっているかを確かめる。新しい試験のサイトを足したときに、ここへ書き忘れると
 * 検索エンジンに知らせられないので、知らせる前に毎回確かめ、漏れがあれば名前を出す。
 *
 * @returns 漏れの説明の一覧（なければ空）
 */
function findMissingSites() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const robots = fs.readFileSync(path.join(root, "apps/portal/src/app/robots.ts"), "utf8");
  const known = new Set(Object.values(ORIGINS));
  const problems = [];
  for (const app of fs.readdirSync(path.join(root, "apps"))) {
    const file = path.join(root, "apps", app, "wrangler.jsonc");
    if (!fs.existsSync(file)) continue;
    // "pattern": "study-shiken.com/<住所>" の形（最後に /* のないほう）だけを拾う。env.dev の routes は空なので拾わない
    for (const m of fs.readFileSync(file, "utf8").matchAll(/"pattern":\s*"study-shiken\.com(\/[a-z0-9-]+)"/g)) {
      const sitePath = m[1];
      if (!known.has(`https://study-shiken.com${sitePath}`)) problems.push(`scripts/seo-notify.mjs の ORIGINS に ${sitePath}（apps/${app}）がありません`);
      if (!robots.includes(`"${sitePath}"`)) problems.push(`apps/portal/src/app/robots.ts の MOVED_SITE_PATHS に ${sitePath}（apps/${app}）がありません`);
    }
  }
  return problems;
}

/**
 * 引数から、知らせるサイトの一覧を作る。
 * "all" なら全部（週に1回の見直し〈.github/workflows/seo-weekly.yml〉で使う）。それ以外はアプリの名前の JSON の配列。
 *
 * @param arg コマンドの1つめの引数
 * @returns サイトの頭の URL の一覧
 */
function originsFor(arg) {
  if (arg === "all") return Object.values(ORIGINS);
  const apps = JSON.parse(arg ?? "[]");
  return apps.filter((app) => ORIGINS[app]).map((app) => ORIGINS[app]);
}

/** コマンドとして動かしたときの処理 */
async function main() {
  // 登録の漏れは、知らせる前に出しておく（漏れていても、分かっているサイトには知らせる。最後に失敗として終わる）
  const missing = findMissingSites();
  for (const problem of missing) console.error(`登録の漏れ：${problem}`);

  const origins = originsFor(process.argv[2]);
  if (origins.length === 0) {
    console.log("知らせるサイトはありません");
    if (missing.length > 0) process.exit(1);
    return;
  }

  // 1つのサイトで失敗しても、ほかのサイトには送る。失敗があれば、最後に失敗として終わる
  let ok = missing.length === 0;
  for (const origin of origins) ok = (await sendIndexNow(origin)) && ok;

  const json = process.env.GSC_OAUTH_JSON;
  if (!json) {
    console.log("GSC_OAUTH_JSON がないので、Search Console への送信は飛ばします");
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
