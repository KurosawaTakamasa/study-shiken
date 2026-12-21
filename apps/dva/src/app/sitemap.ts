/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。
  トップ・模擬試験の一覧・分野別の練習の一覧を載せます（ログイン・マイページ・準備中の記事の一覧などは載せない）。
  公開の前（src/lib/site.ts の indexable が false）は、robots.txt（robots.ts）がこの sitemap の場所を知らせません。
  記事を書いたら、SAA の sitemap（apps/saa/src/app/sitemap.ts）と同じく、記事の一覧とすべての記事を足します。
*/

import type { MetadataRoute } from "next";

import { SITE } from "@/lib/site";

/** ページの中身を最後に大きく変えた日（画面を作った日） */
const UPDATED = "2026-12-21";

/** sitemap.xml の中身 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE.siteOrigin, lastModified: UPDATED },
    { url: `${SITE.siteOrigin}/mock`, lastModified: UPDATED },
    { url: `${SITE.siteOrigin}/practice`, lastModified: UPDATED },
    // 回の開始画面（/sets/…）は載せない。よく似たページが多く、検索に出さない（noindex）ことにしたため（2026-12-13。docs/research/seo-gsc-2026-12-13.md）
  ];
}
