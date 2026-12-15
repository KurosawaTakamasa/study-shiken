/*
  ================================================================
  ルートレイアウト（すべての画面の外枠）── Python 3 実践試験 模試
  ================================================================
  外枠（ヘッダー・フッター・PWA の部品）と、サイト全体の metadata は、AWS 認定・支援士・G検定のサイトと共有の部品
  （packages/cert-ui/src/pages/Shell.tsx）にあります。ここでは、このサイトの設定（src/lib/site.ts）を渡すだけです。
  検索に載せるかどうかは site.ts の indexable で決まります（公開の前なので false。すべてのページに noindex が付く）。
  フッターの「Pythonエンジニア育成推進協会とは関係のない、個人の非公式な演習サイト」の表示も、site.ts の disclaimer から共有の部品が出します。

  解説記事へのリンクは、共有の部品のヘッダー（Shell.tsx の NAV）にあります。記事の一覧は src/app/articles/page.tsx
  （PY-4 では「準備中」のページだった。PY-5〈2026-12-15〉で記事を書き、一覧のページにした）。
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
