/*
  robots.txt（検索エンジンの巡回ロボットに「どこを読んでよいか」を伝えるファイル）。
  Next.js の決まった名前のファイルで、/robots.txt として出ます（中身はビルドのときに作られる）。

  すべてのページを読んでよいことにし、sitemap.xml の場所を伝えます。
  検索に出したくないページ（解答画面・マイページなど）は、ここで止めずに、
  ページの側で noindex を付けています（理由は src/lib/seo.ts）。
*/

import type { MetadataRoute } from "next";

import { SITE_ORIGIN } from "@/lib/brand";

/** robots.txt の中身 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
