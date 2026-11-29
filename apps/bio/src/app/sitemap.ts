/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。
  トップ・模擬試験の一覧・章別の練習の一覧と、すべての回の開始画面を載せます。
  「この端末の記録」（/history）は利用者ごとの中身なので載せません。
  公開の前（INDEXABLE が false）は robots.txt で知らせていないので、検索エンジンには使われません（公開のときにそのまま使える）。
*/

import type { MetadataRoute } from "next";

import { SITE_ORIGIN } from "@/lib/brand";
import { loadSets } from "@/lib/questions.server";

/** ページの中身を最後に大きく変えた日 */
const UPDATED = "2026-11-29";

/** sitemap.xml の中身 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_ORIGIN}/`, lastModified: UPDATED },
    { url: `${SITE_ORIGIN}/mock`, lastModified: UPDATED },
    { url: `${SITE_ORIGIN}/practice`, lastModified: UPDATED },
    ...loadSets().map((s) => ({ url: `${SITE_ORIGIN}/sets/${s.id}`, lastModified: UPDATED })),
  ];
}
