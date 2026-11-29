/*
  ================================================================
  入口のサイト（study-shiken.com）のすべての画面に共通する外枠（ルートレイアウト）
  ================================================================
  上から「ヘッダー → 各画面の本文 → フッター」と並べます。日本語のサイトなので lang="ja"。
  見た目は基本情報のアプリ（apps/fe）にそろえています（紺色のヘッダー。docs/design/guidelines.md）。

  このサイトは、だれが見ても同じ内容の静的なページだけです（ログイン・利用者ごとのデータはない）。
*/

import type { Metadata } from "next";
import Link from "next/link";

import { DISCLAIMER, LEGAL_LINKS, SITE_NAME, SITE_ORIGIN, TAGLINE } from "@/lib/brand";

import "./globals.css";

/*
  metadata ＝ ページの題名や説明。
  metadataBase ＝ 正規の URL や画像の URL の頭に付けるドメイン（ページでは "/about" のように書けばよくなる）。
  title.template の %s には、各画面の題名が入る。
*/
export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: `${SITE_NAME}｜資格試験の無料模擬試験（基本情報 科目B・AWS AI プラクティショナー）`, template: `%s｜${SITE_NAME}` },
  description: TAGLINE,
};

/** フッターのリンクの見た目（押せる高さを 44px 以上にする。docs/design/guidelines.md） */
const FOOTER_LINK = "inline-flex min-h-11 items-center text-navy underline underline-offset-4 hover:no-underline";

/**
 * ルートレイアウト。
 * LayoutProps<"/"> は Next.js 16 が自動で用意する型で、children（中に入る画面）を含みます。
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full">
      <body className="flex min-h-full flex-col">
        <header className="bg-navy text-white">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-5 gap-y-1 px-4 py-2">
            <Link href="/" className="inline-flex min-h-11 items-center text-lg font-bold focus-visible:outline-3 focus-visible:outline-white">
              {SITE_NAME}
            </Link>
            <nav aria-label="サイトの案内" className="text-sm font-bold">
              <Link href="/about" className="inline-flex min-h-11 items-center hover:underline focus-visible:outline-3 focus-visible:outline-white">
                運営者について
              </Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="mt-auto border-t border-line bg-white">
          <div className="mx-auto w-full max-w-5xl px-4 py-6 text-sm">
            {/* flex-wrap ＝ 入りきらないときは折り返す（スマホ幅で横にはみ出さないように） */}
            <ul className="flex flex-wrap gap-x-5">
              <li>
                <Link href="/about" className={FOOTER_LINK}>
                  運営者について
                </Link>
              </li>
              {LEGAL_LINKS.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className={FOOTER_LINK}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-sub">{DISCLAIMER}</p>
            <p className="mt-2 text-xs text-sub">© 2026 {SITE_NAME}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
