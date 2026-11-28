/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。
  入口のページ（トップ・運営者）だけを載せます。各試験のアプリのページは、それぞれのサイトの sitemap.xml に載っています。
  lastModified（最後に変えた日）は、お知らせの最新の日付にそろえます（トップの中身がいちばん変わるのはお知らせのため）。
*/

import type { MetadataRoute } from "next";

import { SITE_ORIGIN } from "@/lib/brand";
import { NEWS } from "@/lib/news";

/** sitemap.xml の中身 */
export default function sitemap(): MetadataRoute.Sitemap {
  const latest = NEWS[0]?.date ?? "2026-11-28";
  return [
    { url: `${SITE_ORIGIN}/`, lastModified: latest },
    { url: `${SITE_ORIGIN}/about`, lastModified: "2026-11-28" },
  ];
}
