/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。
  トップ・模擬試験の一覧・章別の練習の一覧・すべての回の開始画面と、
  用語（入口・章ごとの一覧・用語ごとのページ）・解説記事（一覧と各記事）を載せます。
  「この端末の記録」（/history）と、用語のカード・クイズ（/words/cards・/words/quiz。操作する画面で、読む中身がない）は載せません。

  ■ 公開の前（src/lib/brand.ts の INDEXABLE が false）は、空にする
    公開の前はサイト全体が noindex です。sitemap にページを並べると「検索に載せたいページ」と伝えることになり、
    noindex と食い違うので、INDEXABLE が true のときだけページを並べます（robots.txt も、そのときだけ sitemap を知らせる）。
*/

import type { MetadataRoute } from "next";

import { FIELDS } from "@study-shiken/bio-core/fields";
import { TERMS } from "@study-shiken/bio-core/terms";

import { ARTICLES } from "@/lib/articles";
import { INDEXABLE, SITE_ORIGIN } from "@/lib/brand";
import { loadSets } from "@/lib/questions.server";
import { chapterPath, termPath } from "@/lib/words";

/** ページの中身を最後に大きく変えた日 */
const UPDATED = "2026-11-29";

/**
 * sitemap.xml に載せるページの一覧（公開のスイッチに関係なく作る。単体テストで中身を確かめるため）。
 */
export function sitemapEntries(): MetadataRoute.Sitemap {
  return [
    // トップは最後に / を付けない（住所の頭の下では /bio/ が /bio へ転送されるため。2026-12-21）
    { url: SITE_ORIGIN, lastModified: UPDATED },
    { url: `${SITE_ORIGIN}/mock`, lastModified: UPDATED },
    { url: `${SITE_ORIGIN}/practice`, lastModified: UPDATED },
    ...loadSets().map((s) => ({ url: `${SITE_ORIGIN}/sets/${s.id}`, lastModified: UPDATED })),
    { url: `${SITE_ORIGIN}/words`, lastModified: UPDATED },
    ...FIELDS.map((f) => ({ url: `${SITE_ORIGIN}${chapterPath(f.id)}`, lastModified: UPDATED })),
    ...TERMS.map((t) => ({ url: `${SITE_ORIGIN}${termPath(t.slug)}`, lastModified: UPDATED })),
    { url: `${SITE_ORIGIN}/articles`, lastModified: ARTICLES.map((a) => a.updated).sort().at(-1) ?? UPDATED },
    ...ARTICLES.map((a) => ({ url: `${SITE_ORIGIN}/articles/${a.slug}`, lastModified: a.updated })),
  ];
}

/** sitemap.xml の中身（公開の前は空） */
export default function sitemap(): MetadataRoute.Sitemap {
  return INDEXABLE ? sitemapEntries() : [];
}
