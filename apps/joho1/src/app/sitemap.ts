/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。
  トップ・模擬試験の一覧・論点の練習の一覧と、すべての回の開始画面を載せます。
  記録（/record）は、利用者ごとに中身が違うので載せません。
  公開の前は見本の回も載りますが、どのページにも noindex が付いているので、検索には出ません（src/app/layout.tsx）。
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
