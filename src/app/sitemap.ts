/*
  sitemap.xml（このサイトの「検索に出したいページ」の一覧を、検索エンジンに渡すファイル）。
  Next.js の決まった名前のファイルで、/sitemap.xml として出ます（中身はビルドのときに作られる）。

  載せるもの：
    - トップ・模擬試験と練習の一覧・1問ずつ・料金・法務ページ（src/lib/seo.ts の SITEMAP_PAGES）
    - すべてのセットの開始画面（/sets/<セットID>。content/sets/sets.json から）
  解答画面・結果・マイページ・ログインなど、検索に出さないページは載せません。

  priority ＝ サイトの中での大事さの目安（0〜1）。検索エンジンが参考にすることがある程度のものです。
  lastModified（最後に変えた日）は付けません。ビルドのたびに「今日」にすると、変わっていないページまで
  「変わった」と伝えてしまい、かえって信用されなくなるためです。
*/

import type { MetadataRoute } from "next";

import { SITE_ORIGIN } from "@/lib/brand";
import { SITEMAP_PAGES } from "@/lib/seo";
import { getAllSets } from "@/lib/sets";

/** sitemap.xml の中身 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = SITEMAP_PAGES.map((p) => ({ url: `${SITE_ORIGIN}${p.path === "/" ? "" : p.path}`, priority: p.priority }));
  // 無料のセットは、だれでも解けるので少し高く。有料のセットは開始画面（説明と案内）だけが見える
  const sets = getAllSets().map((s) => ({ url: `${SITE_ORIGIN}/sets/${s.id}`, priority: s.isFree ? 0.8 : 0.5 }));
  return [...pages, ...sets];
}
