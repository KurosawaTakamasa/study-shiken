/*
  ================================================================
  ルートレイアウト（すべての画面の外枠）── AWS 認定 クラウドプラクティショナー模試
  ================================================================
  外枠（ヘッダー・フッター・PWA の部品）と、サイト全体の metadata は、SAA のサイトと共有の部品
  （packages/cert-ui/src/pages/Shell.tsx）にあります。ここでは、このサイトの設定（src/lib/site.ts）を渡すだけです。
  検索に載せるかどうかは site.ts の indexable で決まります（2026-12-03 に公開して true。false の間は、すべてのページに noindex が付く）。

  解説記事へのリンクは、共有の部品のヘッダー（Shell.tsx の NAV）にあります（2026-12-03）。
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
