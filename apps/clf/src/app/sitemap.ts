/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。
  トップ・模擬試験の一覧・分野別の練習の一覧と、すべての回の開始画面、解説記事の一覧と各記事を載せます
  （ログイン・マイページなどは載せない）。robots.txt（robots.ts）が、この sitemap.xml の場所を検索エンジンに伝えます。
  解説記事（2026-12-03 の AWS-9 で足した）の最終更新日は、src/lib/articles.ts の各記事の updated です。
*/

import type { MetadataRoute } from "next";

import { ARTICLES } from "@/lib/articles";
import { SETS } from "@/lib/sets";
import { SITE } from "@/lib/site";

/** ページの中身を最後に大きく変えた日（画面を作った日） */
const UPDATED = "2026-12-02";

/** トップを最後に変えた日（2026-12-03 に解説記事への案内を足した） */
const HOME_UPDATED = "2026-12-03";

/** sitemap.xml の中身 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE.siteOrigin}/`, lastModified: HOME_UPDATED },
    { url: `${SITE.siteOrigin}/mock`, lastModified: UPDATED },
    { url: `${SITE.siteOrigin}/practice`, lastModified: UPDATED },
    ...SETS.map((s) => ({ url: `${SITE.siteOrigin}/sets/${s.id}`, lastModified: UPDATED })),
    // 記事の一覧の更新日は、いちばん新しい記事の更新日（記事を足す・直すと、一覧の中身も変わるため）
    { url: `${SITE.siteOrigin}/articles`, lastModified: ARTICLES.map((a) => a.updated).sort().at(-1) ?? UPDATED },
    ...ARTICLES.map((a) => ({ url: `${SITE.siteOrigin}/articles/${a.slug}`, lastModified: a.updated })),
  ];
}
