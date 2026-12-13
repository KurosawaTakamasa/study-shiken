/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。
  トップ・模擬試験の一覧・分野別の練習の一覧と、解説記事の一覧と各記事を載せます（ログイン・マイページ・回の開始画面などは載せない）。
  AIB のアプリ（apps/aib/src/app/sitemap.ts）と同じ作りです。解説記事（GK-5）の最終更新日は、src/lib/articles.ts の各記事の updated です。

  公開の前（src/lib/site.ts の indexable が false）は、robots.txt（robots.ts）がこのファイルの場所を知らせないので、
  検索エンジンには伝わりません。公開（GK-6）で indexable を true にすると知らせるようになります。
  本番に出したあとに IndexNow・Search Console へ知らせるのは、CI の scripts/seo-notify.mjs です。
  そこの ORIGINS に gk はまだなく、公開（GK-6）で足します（noindex の間は知らせない）。
*/

import type { MetadataRoute } from "next";

import { ARTICLES } from "@/lib/articles";
import { SITE } from "@/lib/site";

/** ページの中身を最後に大きく変えた日（画面を作った日。GK-4） */
const UPDATED = "2026-12-13";

/** トップを最後に変えた日（2026-12-13 の GK-5 で解説記事への案内を足した） */
const HOME_UPDATED = "2026-12-13";

/** sitemap.xml の中身 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE.siteOrigin}/`, lastModified: HOME_UPDATED },
    { url: `${SITE.siteOrigin}/mock`, lastModified: UPDATED },
    { url: `${SITE.siteOrigin}/practice`, lastModified: UPDATED },
    // 回の開始画面（/sets/…）は載せない。よく似たページが多く、検索に出さない（noindex）ことにしたため（2026-12-13。docs/research/seo-gsc-2026-12-13.md）
    // 記事の一覧の更新日は、いちばん新しい記事の更新日（記事を足す・直すと、一覧の中身も変わるため）
    { url: `${SITE.siteOrigin}/articles`, lastModified: ARTICLES.map((a) => a.updated).sort().at(-1) ?? UPDATED },
    ...ARTICLES.map((a) => ({ url: `${SITE.siteOrigin}/articles/${a.slug}`, lastModified: a.updated })),
  ];
}
