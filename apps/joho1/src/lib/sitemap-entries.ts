/*
  ================================================================
  sitemap.xml に載せるページの一覧を作る（src/app/sitemap.ts から使う）
  ================================================================
  公開のスイッチ（SITE_PUBLIC）を引数で受け取る関数にしているのは、単体テスト（sitemap-entries.test.ts）で
  「公開のあとはすべてのページが載る」「公開の前はトップだけ」の両方を確かめられるようにするためです。
  ページを足したら、ここにも足します（足し忘れは単体テストで見つける）。
*/

import type { MetadataRoute } from "next";

import { WORDS } from "@study-shiken/joho1-core/words";

import { ARTICLES } from "@/lib/articles";
import { SITE_ORIGIN } from "@/lib/brand";
import { loadSets } from "@/lib/questions.server";
import { topicsWithPage } from "@/lib/topic-pages";

/** ページの中身を最後に大きく変えた日 */
const UPDATED = "2026-11-29";

/**
 * sitemap.xml に載せるページ。
 *
 * @param sitePublic 公開のスイッチ（src/lib/brand.ts の SITE_PUBLIC）
 * @returns ページの URL と更新日の並び
 */
export function sitemapEntries(sitePublic: boolean): MetadataRoute.Sitemap {
  // トップは最後に / を付けない（住所の頭の下では /joho1/ が /joho1 へ転送されるため。2026-12-21）
  const top = { url: SITE_ORIGIN, lastModified: UPDATED };
  if (!sitePublic) return [top];
  const page = (path: string, lastModified = UPDATED) => ({ url: `${SITE_ORIGIN}${path}`, lastModified });
  return [
    top,
    page("/mock"),
    page("/practice"),
    // 公開のときの loadSets は、確認の済んだ問題の回だけを返す（見本の回は入らない。src/lib/questions.server.ts）
    ...loadSets().map((s) => page(`/sets/${s.id}`)),
    page("/words"),
    page("/words/cards"),
    page("/words/quiz"),
    ...WORDS.map((w) => page(`/words/${w.slug}`)),
    page("/topics"),
    ...topicsWithPage().map((t) => page(`/topics/${t.id}`)),
    page("/articles"),
    ...ARTICLES.map((a) => page(`/articles/${a.slug}`, a.updated)),
  ];
}
