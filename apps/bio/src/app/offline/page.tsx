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
import { noindexMetadata } from "@/lib/seo";

// 電波がないときの案内だけのページなので、検索には載せない（noindex。src/lib/seo.ts の noindexMetadata）
export const metadata: Metadata = noindexMetadata({
  title: "オフライン",
  description: "インターネットにつながっていないときに出る案内のページです。つながったら、もう一度開いてください。",
});

/** オフラインの案内のページ（受け取る値はない） */
export default function OfflinePage() {
  return <OfflineNotice appName={APP_NAME} />;
}
