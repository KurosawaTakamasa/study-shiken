/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。
  トップ・模擬試験の一覧・分野別の練習の一覧を載せます（ログイン・マイページ・回の開始画面などは載せない）。
  公開の前（src/lib/site.ts の indexable が false）は、robots.txt（robots.ts）がこのファイルの場所を知らせないので、
  検索エンジンには伝わりません。公開（GK-6）で indexable を true にすると知らせるようになります。
  解説記事（GK-5）を書いたら、AIB のアプリ（apps/aib/src/app/sitemap.ts）と同じく、記事の一覧と各記事を足します。
*/

import type { MetadataRoute } from "next";

import { SITE } from "@/lib/site";

/** ページの中身を最後に大きく変えた日（画面を作った日。GK-4） */
const UPDATED = "2026-12-13";

/** sitemap.xml の中身 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE.siteOrigin}/`, lastModified: UPDATED },
    { url: `${SITE.siteOrigin}/mock`, lastModified: UPDATED },
    { url: `${SITE.siteOrigin}/practice`, lastModified: UPDATED },
    // 回の開始画面（/sets/…）は載せない。よく似たページが多く、検索に出さない（noindex）ことにしたため（2026-12-13。docs/research/seo-gsc-2026-12-13.md）
  ];
}
