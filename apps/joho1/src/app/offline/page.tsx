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

export const metadata: Metadata = {
  title: "オフライン",
  // 説明もこのページ用の文にする（書かないと、トップページと同じサイトの説明が入るため）
  description: "インターネットにつながっていないときに出る案内のページです。",
  // index: false ＝ 検索結果に出さない。follow: false ＝ ページの中のリンクもたどらなくてよい
  robots: { index: false, follow: false },
};

/** オフラインの案内のページ（受け取る値はない） */
export default function OfflinePage() {
  return <OfflineNotice appName={APP_NAME} />;
}
