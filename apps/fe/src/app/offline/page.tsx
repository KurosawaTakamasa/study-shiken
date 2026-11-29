/*
  オフラインのときの案内のページ（/offline。PWA。2026-11-29）。
  インターネットにつながらないときに、Service Worker（public/sw.js）が、開こうとしたページのかわりにこのページの中身を返します。
  Service Worker は、最初に登録されたときにこのページを取っておく（キャッシュする）ので、つながっていないときでも出せます。

  だれが見ても同じ中身の静的なページです（ビルドのときに作られる）。
  中身の部品は3つのアプリで共通なので、packages/ui/src/OfflineNotice.tsx にあります。

  検索には出しません（noindex）。検索から直接ここに来ても、意味のないページのため。sitemap.xml にも載せていません。
*/

import type { Metadata } from "next";

import { OfflineNotice } from "@study-shiken/ui/OfflineNotice";

import { APP_NAME } from "@/lib/brand";
import { privatePage } from "@/lib/seo";

// 説明（description）もページごとに書く（2026-11-29 SEO の点検。書かないとトップページの説明が付くため。src/lib/seo.ts の privatePage）
// 検索結果に出さない（index: false）・ページの中のリンクもたどらなくてよい（follow: false）は、privatePage の既定の NOINDEX
export const metadata: Metadata = privatePage("オフライン", "インターネットにつながっていないときに出る案内のページです。");

/** オフラインの案内のページ（受け取る値はない） */
export default function OfflinePage() {
  return <OfflineNotice appName={APP_NAME} />;
}
