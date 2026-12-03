/*
  ================================================================
  ルートレイアウト（すべての画面の外枠）── AWS 認定 ソリューションアーキテクト アソシエイト模試
  ================================================================
  外枠（ヘッダー・フッター・PWA の部品）と、サイト全体の metadata は、CLF のサイトと共有の部品
  （packages/cert-ui/src/pages/Shell.tsx）にあります。ここでは、このサイトの設定（src/lib/site.ts）を渡すだけです。
  公開の前なので、すべてのページに noindex（検索に載せない印）が付きます（site.ts の indexable が false）。
*/

import { certViewport, CertShell, layoutMetadata } from "@study-shiken/cert-ui/pages/Shell";

import { SITE } from "@/lib/site";

import "./globals.css";

/** サイト全体の metadata（題名・説明・noindex など。Shell.tsx の layoutMetadata の説明） */
export const metadata = layoutMetadata(SITE);

/** スマホでの表示のしかた（ブラウザの上の帯の色） */
export const viewport = certViewport;

/**
 * ルートレイアウト。
 * LayoutProps<"/"> は Next.js 16 が自動で用意する型で、children（中に入る画面）を含みます。
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return <CertShell site={SITE}>{children}</CertShell>;
}
