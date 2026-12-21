/*
  ================================================================
  IndexNow で、ページが増えた・変わったことを検索エンジンに知らせる（npm run seo:indexnow）
  ================================================================
  IndexNow ＝ サイトの側から「この URL が新しくなった」と検索エンジンに知らせる、共通のしくみです。
  Bing・Yandex などが受け付けています（Google は受け付けていないので、Google には Search Console で sitemap を送る）。
  https://www.indexnow.org/documentation

  ■ 手順
    1. 本番の sitemap.xml（https://study-shiken.com/fe/sitemap.xml）を読み、載っている URL をすべて集める
    2. それを1回の POST で https://api.indexnow.org/indexnow に送る
  ■ ほかのサイト（2026-11-29）
    npm run seo:indexnow -- --all とすると、入口（study-shiken.com）・AWS AI（aif）・情報Ⅰ（joho1）・生物（bio）・CLF・SAA・AIB・情報処理安全確保支援士（sc）にも、
    サイトごとに同じ手順で送ります（IndexNow は、1回に送る URL がすべて同じサイト〈host〉である必要があるため）。
    鍵のファイルは、9つのアプリの public/ に同じものを置いています（2026-12-03 に CLF・SAA・AIB を、2026-12-05 に SC を足した）。
  2026-12-13 から、本番に出すと CI（.github/workflows/deploy.yml の seo）が、出したサイトの分を自動で送ります
  （中身は scripts/seo-notify.mjs。Search Console への sitemap の送り直しも一緒）。
  このスクリプトは、CI を通さずに送り直したいときに、手で実行します。
  毎日の「今日の1問」のページは、sitemap にはじめから載っているので、配信のたびに送る必要はありません。

  ■ 鍵（key）について
    IndexNow では、「このサイトの持ち主が送っている」ことを示すために、決まった文字列（鍵）を
    サイトの public/<鍵>.txt に置き、送るときにも同じ鍵を付けます。検索エンジンはそのファイルを読んで、
    中身が一致するかを確かめます。この鍵は、決まりの上で公開されるもの（だれでも読める）なので、秘密の値ではありません。
    鍵を変えるときは、public/ の .txt と、下の KEY の両方を変えます。
*/

import { PORTAL_ORIGIN, SITE_ORIGIN } from "../shared/brand";

/** --all のときに送るサイト（このアプリ・入口・AWS AI） */
const ALL_ORIGINS = [
  SITE_ORIGIN,
  PORTAL_ORIGIN,
  "https://study-shiken.com/aif",
  "https://study-shiken.com/joho1", // 2026-11-29 公開。2026-12-21 に joho1.study-shiken.com から移した
  "https://study-shiken.com/bio", // 2026-11-29 公開。2026-12-21 に bio.study-shiken.com から移した
  "https://study-shiken.com/clf", // 2026-12-03 公開。2026-12-20 に clf.study-shiken.com から移した
  "https://study-shiken.com/saa", // 2026-12-03 公開
  "https://study-shiken.com/aib", // 2026-12-03 公開（AI Business Strategist）
  "https://study-shiken.com/sc", // 2026-12-05 公開（情報処理安全確保支援士 科目A-2）
];

/** 鍵（public/<鍵>.txt と同じ文字列） */
const KEY = "f423444a1372db4512438db7b12deb17";

/**
 * 1つのサイトの sitemap.xml の URL を、IndexNow に送る。
 *
 * @param origin サイトの頭の URL（例：https://study-shiken.com/fe）
 */
async function submit(origin: string): Promise<void> {
  const sitemap = await (await fetch(`${origin}/sitemap.xml`)).text();
  // <loc>〜</loc> の中の URL を集める（このサイトの sitemap は1つのファイルだけ）
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (urls.length === 0) throw new Error("sitemap.xml に URL がありません");

  const host = new URL(origin).host;
  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: KEY, keyLocation: `${origin}/${KEY}.txt`, urlList: urls }),
  });
  // 200 ＝ 受け付けた、202 ＝ 受け付けた（鍵の確かめはこれから）。それ以外は失敗
  console.log(`${host}：${urls.length} 件の URL を送りました：${response.status} ${response.statusText}`);
  if (response.status !== 200 && response.status !== 202) {
    console.error(await response.text());
    process.exit(1);
  }
}

/** コマンドとして動かしたときの処理（--all なら3つのサイト、なければこのサイトだけ） */
async function main(): Promise<void> {
  const origins = process.argv.includes("--all") ? ALL_ORIGINS : [SITE_ORIGIN];
  for (const origin of origins) await submit(origin);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
