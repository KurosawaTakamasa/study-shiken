/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。
  トップ・模擬試験の一覧・分野別の練習の一覧と、すべての回の開始画面、解説記事の一覧とすべての記事を載せます
  （ログイン・マイページなどは載せない）。robots.txt（robots.ts）が、この sitemap の場所を検索エンジンに知らせます。
  記事は 2026-12-03（AWS-9）に足しました。記事の日付は src/lib/articles.ts の更新日（updated）を使います。
*/

import type { MetadataRoute } from "next";

import { ARTICLES } from "@/lib/articles";
import { SETS } from "@/lib/sets";
import { SITE } from "@/lib/site";

/** ページの中身を最後に大きく変えた日（画面を作った日） */
const UPDATED = "2026-12-02";
/** トップの更新日（解説記事の節を足した日） */
const HOME_UPDATED = "2026-12-03";

/** 記事の一覧の更新日（いちばん新しい記事の更新日。"YYYY-MM-DD" は文字のまま並べても日付の順になる） */
const ARTICLES_UPDATED = ARTICLES.map((a) => a.updated).sort().at(-1) ?? HOME_UPDATED;

/** sitemap.xml の中身 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE.siteOrigin}/`, lastModified: HOME_UPDATED },
    { url: `${SITE.siteOrigin}/mock`, lastModified: UPDATED },
    { url: `${SITE.siteOrigin}/practice`, lastModified: UPDATED },
    ...SETS.map((s) => ({ url: `${SITE.siteOrigin}/sets/${s.id}`, lastModified: UPDATED })),
    { url: `${SITE.siteOrigin}/articles`, lastModified: ARTICLES_UPDATED },
    ...ARTICLES.map((a) => ({ url: `${SITE.siteOrigin}/articles/${a.slug}`, lastModified: a.updated })),
  ];
}
