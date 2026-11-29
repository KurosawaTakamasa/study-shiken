/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。2026-11-29 に公開したときに追加。
  トップ・模擬試験の一覧・分野別の練習の一覧・解説記事と、すべての回の開始画面を載せます。
  ログイン・マイページ・見直し・1問ずつは、利用者ごとの中身なので載せません。
*/

import type { MetadataRoute } from "next";

import { SITE_ORIGIN } from "@/lib/brand";
import { ARTICLES } from "@/lib/articles";
import { loadSets } from "@/lib/questions.server";

/** ページの中身を最後に大きく変えた日（回の組を作った日） */
const UPDATED = "2026-11-29";

/** sitemap.xml の中身 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_ORIGIN}/`, lastModified: UPDATED },
    { url: `${SITE_ORIGIN}/mock`, lastModified: UPDATED },
    { url: `${SITE_ORIGIN}/practice`, lastModified: UPDATED },
    { url: `${SITE_ORIGIN}/articles`, lastModified: ARTICLES.map((a) => a.updated).sort().at(-1) ?? UPDATED },
    ...ARTICLES.map((a) => ({ url: `${SITE_ORIGIN}/articles/${a.slug}`, lastModified: a.updated })),
    ...loadSets().map((s) => ({ url: `${SITE_ORIGIN}/sets/${s.id}`, lastModified: UPDATED })),
  ];
}
