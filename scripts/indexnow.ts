/*
  ================================================================
  IndexNow で、ページが増えた・変わったことを検索エンジンに知らせる（npm run seo:indexnow）
  ================================================================
  IndexNow ＝ サイトの側から「この URL が新しくなった」と検索エンジンに知らせる、共通のしくみです。
  Bing・Yandex などが受け付けています（Google は受け付けていないので、Google には Search Console で sitemap を送る）。
  https://www.indexnow.org/documentation

  ■ 手順
    1. 本番の sitemap.xml（https://fe.study-shiken.com/sitemap.xml）を読み、載っている URL をすべて集める
    2. それを1回の POST で https://api.indexnow.org/indexnow に送る
  本番に新しいページを入れたあと（記事を足した、問題を足した など）に、手で実行します。
  毎日の「今日の1問」のページは、sitemap にはじめから載っているので、配信のたびに送る必要はありません。

  ■ 鍵（key）について
    IndexNow では、「このサイトの持ち主が送っている」ことを示すために、決まった文字列（鍵）を
    サイトの public/<鍵>.txt に置き、送るときにも同じ鍵を付けます。検索エンジンはそのファイルを読んで、
    中身が一致するかを確かめます。この鍵は、決まりの上で公開されるもの（だれでも読める）なので、秘密の値ではありません。
    鍵を変えるときは、public/ の .txt と、下の KEY の両方を変えます。
*/

import { SITE_ORIGIN } from "../shared/brand";

/** 鍵（public/<鍵>.txt と同じ文字列） */
const KEY = "f423444a1372db4512438db7b12deb17";

async function main(): Promise<void> {
  const sitemap = await (await fetch(`${SITE_ORIGIN}/sitemap.xml`)).text();
  // <loc>〜</loc> の中の URL を集める（このサイトの sitemap は1つのファイルだけ）
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (urls.length === 0) throw new Error("sitemap.xml に URL がありません");

  const host = new URL(SITE_ORIGIN).host;
  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: KEY, keyLocation: `${SITE_ORIGIN}/${KEY}.txt`, urlList: urls }),
  });
  // 200 ＝ 受け付けた、202 ＝ 受け付けた（鍵の確かめはこれから）。それ以外は失敗
  console.log(`${urls.length} 件の URL を送りました：${response.status} ${response.statusText}`);
  if (response.status !== 200 && response.status !== 202) {
    console.error(await response.text());
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
