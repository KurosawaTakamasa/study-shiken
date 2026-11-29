/*
  robots.txt（検索エンジンの巡回ロボットに「どこを読んでよいか」を伝えるファイル）。2026-11-29 に公開したときに追加。
  Next.js の決まった名前のファイルで、/robots.txt として出ます。すべてのページを読んでよいことにし、sitemap.xml の場所を伝えます。
  ログイン・マイページなどは、それぞれのページの noindex で検索に載せないようにしています（読むのは止めない）。
*/

import type { MetadataRoute } from "next";

import { SITE_ORIGIN } from "@/lib/brand";

/** robots.txt の中身 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_ORIGIN}/sitemap.xml` };
}
