/*
  sitemap.xml（検索エンジンに「このサイトのページの一覧」を伝えるファイル）。
  中身は src/lib/sitemap-entries.ts の sitemapEntries が作ります（単体テストで確かめられるように、関数を分けている）。

  ■ 公開のスイッチ（src/lib/brand.ts の SITE_PUBLIC）
    true（公開のあと）… トップ・模擬試験・論点の練習・回・用語集・用語・論点・記事など、すべての公開ページを載せる
    false（公開の前）… トップだけを載せる。どのページにも noindex が付いていて、検索には出ないので、
      ページの一覧を知らせる意味がなく、確認前の問題で組んだ「見本の回」の URL を広めないためです（2026-11-29）。
  記録（/record）・オフラインの案内（/offline）は、利用者ごとに中身が違う・検索に出すものではないので、どちらのときも載せません。
*/

import type { MetadataRoute } from "next";

import { SITE_PUBLIC } from "@/lib/brand";
import { sitemapEntries } from "@/lib/sitemap-entries";

/** sitemap.xml の中身 */
export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(SITE_PUBLIC);
}
