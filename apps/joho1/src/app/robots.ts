/*
  robots.txt（検索エンジンの巡回ロボットに「どこを読んでよいか」を伝えるファイル）。
  Next.js の決まった名前のファイルで、/robots.txt として出ます。すべてのページを読んでよいことにし、sitemap.xml の場所を伝えます。

  公開の前（src/lib/brand.ts の SITE_PUBLIC が false）でも、読むことは止めません。
  ここで止める（Disallow）と、検索エンジンがページの noindex の印を読めず、URL だけが検索結果に出ることがあるためです。
  検索に載せないのは、各ページの noindex（src/app/layout.tsx）で行います。
*/

import type { MetadataRoute } from "next";

import { SITE_ORIGIN } from "@/lib/brand";

/** robots.txt の中身 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_ORIGIN}/sitemap.xml` };
}
