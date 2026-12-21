/*
  robots.txt（検索エンジンの巡回ロボットに「どこを読んでよいか」を伝えるファイル）。/robots.txt として出ます。

  ■ 公開の前（src/lib/site.ts の indexable が false）
    読むこと自体は止めず、sitemap.xml も知らせません。検索に載せないのは、ページの noindex（layout.tsx）と
    ヘッダーの X-Robots-Tag（next.config.ts）で行います。robots.txt で読むのを止めてしまうと、ロボットが noindex を読めず、
    URL だけが検索結果に残ることがあるためです（Google の説明。高校生物のアプリ apps/bio と同じ形）。
  ■ dev（確かめ用）の Worker
    本番と同じページがもう1つの URL で見えてしまうので、どこも読まないでほしいと伝えます（Disallow: /）。
    dev へ出す組み立てのときだけ、package.json の deploy:dev が NEXT_PUBLIC_SITE_ENV=dev を入れます（AWS AI のアプリと同じ）。
*/

import type { MetadataRoute } from "next";

import { SITE } from "@/lib/site";

/** dev（確かめ用）の Worker へ出す組み立てかどうか */
const IS_DEV_SITE = process.env.NEXT_PUBLIC_SITE_ENV === "dev";

/** robots.txt の中身 */
export default function robots(): MetadataRoute.Robots {
  if (IS_DEV_SITE) return { rules: { userAgent: "*", disallow: "/" } };
  return SITE.indexable ? { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE.siteOrigin}/sitemap.xml` } : { rules: { userAgent: "*", allow: "/" } };
}
