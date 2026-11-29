/*
  robots.txt（検索エンジンの巡回ロボットに「どこを読んでよいか」を伝えるファイル）。Next.js の決まった名前のファイルで、/robots.txt として出ます。

  公開の前（src/lib/brand.ts の INDEXABLE が false）は、読むこと自体は止めず、sitemap.xml も知らせません。
  検索に載せないのは、ページの noindex（layout.tsx）とヘッダーの X-Robots-Tag（next.config.ts）で行います。
  robots.txt で読むのを止めてしまうと、ロボットが noindex を読めず、URL だけが検索結果に残ることがあるためです（Google の説明）。
*/

import type { MetadataRoute } from "next";

import { INDEXABLE, SITE_ORIGIN } from "@/lib/brand";

/** robots.txt の中身 */
export default function robots(): MetadataRoute.Robots {
  return INDEXABLE ? { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_ORIGIN}/sitemap.xml` } : { rules: { userAgent: "*", allow: "/" } };
}
