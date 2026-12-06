/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。
  トップ・模擬試験の一覧・分野別の練習の一覧と、すべての回の開始画面、解説記事の一覧と各記事を載せます
  （ログイン・マイページなどは載せない）。robots.txt（robots.ts）が、この sitemap.xml の場所を検索エンジンに伝えます。
  解説記事の最終更新日は、src/lib/articles.ts の各記事の updated です（2026-12-05 に3本、2026-12-06 に6本を足した）。
  用語集（/glossary と各語の /glossary/<slug>。2026-12-06）も載せます。更新日は src/lib/glossary.ts の GLOSSARY_UPDATED です。
  記事を足すと、ARTICLES から自動でここにも載ります（articles.test.ts が、記事のフォルダと ARTICLES の食い違いを確かめる）。
*/

import type { MetadataRoute } from "next";

import { ARTICLES } from "@/lib/articles";
import { GLOSSARY, GLOSSARY_PATH, GLOSSARY_UPDATED, glossaryPath } from "@/lib/glossary";
import { SETS } from "@/lib/sets";
import { SITE } from "@/lib/site";

/** ページの中身を最後に大きく変えた日（このサイトを作った日） */
const UPDATED = "2026-12-05";

/** トップを最後に変えた日 */
const HOME_UPDATED = "2026-12-05";

/** 模擬試験・練習の一覧を最後に変えた日（2026-12-06 に、解説記事への案内を足した） */
const LIST_UPDATED = "2026-12-06";

/** sitemap.xml の中身 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE.siteOrigin}/`, lastModified: HOME_UPDATED },
    { url: `${SITE.siteOrigin}/mock`, lastModified: LIST_UPDATED },
    { url: `${SITE.siteOrigin}/practice`, lastModified: LIST_UPDATED },
    ...SETS.map((s) => ({ url: `${SITE.siteOrigin}/sets/${s.id}`, lastModified: UPDATED })),
    // 記事の一覧の更新日は、いちばん新しい記事の更新日（記事を足す・直すと、一覧の中身も変わるため）
    { url: `${SITE.siteOrigin}/articles`, lastModified: ARTICLES.map((a) => a.updated).sort().at(-1) ?? UPDATED },
    ...ARTICLES.map((a) => ({ url: `${SITE.siteOrigin}/articles/${a.slug}`, lastModified: a.updated })),
    // 用語集の一覧と、すべての用語のページ（2026-12-06。src/lib/glossary.ts）
    { url: `${SITE.siteOrigin}${GLOSSARY_PATH}`, lastModified: GLOSSARY_UPDATED },
    ...GLOSSARY.map((e) => ({ url: `${SITE.siteOrigin}${glossaryPath(e.slug)}`, lastModified: GLOSSARY_UPDATED })),
  ];
}
