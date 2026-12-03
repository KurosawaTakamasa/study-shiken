/*
  オフラインのときの案内のページ（/offline。PWA）。インターネットにつながらないときに、Service Worker（public/sw.js）が、
  開こうとしたページのかわりにこのページの中身を返します。検索には出しません（noindex）。
*/

import type { Metadata } from "next";

import { OfflineBody } from "@study-shiken/cert-ui/pages/Simple";

import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "オフライン", robots: { index: false, follow: false } };

/** オフラインの案内のページ */
export default function OfflinePage() {
  return <OfflineBody site={SITE} />;
}
