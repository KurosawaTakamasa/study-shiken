/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。
  トップ・模擬試験の一覧・分野別の練習の一覧と、すべての回の開始画面を載せます（ログイン・マイページなどは載せない）。
  公開の前は、robots.txt で sitemap を知らせていません（robots.ts）。公開したときにそのまま使えるよう、中身は作っておきます。
*/

import type { MetadataRoute } from "next";

import { SETS } from "@/lib/sets";
import { SITE } from "@/lib/site";

/** ページの中身を最後に大きく変えた日（画面を作った日） */
const UPDATED = "2026-12-02";

/** sitemap.xml の中身 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE.siteOrigin}/`, lastModified: UPDATED },
    { url: `${SITE.siteOrigin}/mock`, lastModified: UPDATED },
    { url: `${SITE.siteOrigin}/practice`, lastModified: UPDATED },
    ...SETS.map((s) => ({ url: `${SITE.siteOrigin}/sets/${s.id}`, lastModified: UPDATED })),
  ];
}
