/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。
  入口のページ（トップ・運営者・規約・ポリシー）だけを載せます。各試験のアプリのページは、それぞれのサイトの sitemap.xml に載っています。
  lastModified（最後に変えた日）は、トップはお知らせの最新の日付にそろえます（トップの中身がいちばん変わるのはお知らせのため）。
  ほかのページは、本文を変えた日を手で書きます（中身を変えていないのに日付だけ新しくすると、検索エンジンがこの日付を信じなくなるため）。

  ■ 載せるページの決まり（2026-11-29 の SEO の点検。src/lib/seo.ts の冒頭）
    検索に出すページ（publicPage で作ったページ）だけを載せます。ログイン・マイページ・アカウントの設定・/offline は
    検索に出さない（noindex）ので載せません。公開ページを足したら、ここにも足します
    （載せ忘れ・載せすぎは、E2E の tests/e2e/seo.spec.ts で見つかります）。
*/

import type { MetadataRoute } from "next";

import { SITE_ORIGIN } from "@/lib/brand";
import { NEWS } from "@/lib/news";
import { SME_ARTICLES, SME_ARTICLES_DATE } from "@/lib/sme-articles";
import { subjects } from "@/lib/sme-catalog.json";

/** sitemap.xml の中身 */
export default function sitemap(): MetadataRoute.Sitemap {
  const latest = NEWS[0]?.date ?? "2026-11-28";
  return [
    { url: `${SITE_ORIGIN}/sme`, lastModified: "2026-12-28" },
    { url: `${SITE_ORIGIN}/sme/articles`, lastModified: "2026-12-28" },
    ...SME_ARTICLES.map(({ slug, date }) => ({ url: `${SITE_ORIGIN}/sme/articles/${slug}`, lastModified: date ?? SME_ARTICLES_DATE })),
    ...subjects.map(({ id }) => ({ url: `${SITE_ORIGIN}/sme/${id}`, lastModified: "2026-12-28" })),
    { url: `${SITE_ORIGIN}/`, lastModified: latest },
    // 2026-11-29 … 扱っている試験に情報Ⅰ・高校生物が加わり、試験のサイトへのリンクとパンくずを足した
    { url: `${SITE_ORIGIN}/about`, lastModified: "2026-12-28" },
    // 規約・ポリシー（2026-11-29 に基本情報のサイトから移した。すべてのサイトで共通の文書）
    { url: `${SITE_ORIGIN}/legal/terms`, lastModified: "2026-11-29" },
    { url: `${SITE_ORIGIN}/legal/privacy`, lastModified: "2026-11-29" },
  ];
}
