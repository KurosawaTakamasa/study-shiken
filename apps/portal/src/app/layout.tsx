/*
  ================================================================
  入口のサイト（study-shiken.com）のすべての画面に共通する外枠（ルートレイアウト）
  ================================================================
  上から「ヘッダー → 各画面の本文 → フッター」と並べます。日本語のサイトなので lang="ja"。
  見た目は基本情報のアプリ（apps/fe）にそろえています（紺色のヘッダー。docs/design/guidelines.md）。

  ほとんどのページは、だれが見ても同じ内容の静的なページです。
  2026-11-29 から、ログイン（基本情報・AWS AI と共通の Cognito）と、試験ごとの状況が分かるマイページ（/mypage）を足しました
  （docs/spec/10-multi-exam.md 9-11）。AmplifyClient で全体を包んで、どの画面でもログインを使えるようにし、
  ヘッダーの右側の「ログイン／マイページ・ログアウト」は、ブラウザ側の部品 HeaderAuth が出し分けます。
  ログイン状態はブラウザでしか分からないので、サーバーで作る HTML（静的なページ）はゲストと同じ形のままです。
*/

import type { Metadata, Viewport } from "next";
import Link from "next/link";

import { PWA_THEME_COLOR } from "@study-shiken/ui/pwa";
import { ServiceWorkerRegister } from "@study-shiken/ui/ServiceWorkerRegister";

import { AmplifyClient } from "@/components/AmplifyClient";
import { HeaderAuth } from "@/components/HeaderAuth";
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
  /*
    appleWebApp ＝ iPhone・iPad の Safari で「ホーム画面に追加」したときの設定（PWA。2026-11-29）。
    capable: true … ホーム画面から開いたとき、Safari のアドレスバーを出さず、アプリのように画面いっぱいで開く
    title … ホーム画面のアイコンの下に出る名前（manifest の short_name と同じ）
    statusBarStyle: "default" … 画面のいちばん上（時計や電池の帯）を、ふつうの見た目にする
    アイコンは src/app/apple-icon.png を Next.js が自動で <head> に書きます。
  */
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
};

/*
  viewport ＝ スマホでの表示のしかた（<meta name="viewport"> や <meta name="theme-color">）の設定。
  themeColor ＝ スマホのブラウザの上の帯（アドレスバーなど）と、ホーム画面から起動したときの上の帯の色。
  ヘッダーと同じ紺色にして、つながって見えるようにしています（PWA。2026-11-29。色は packages/ui/src/pwa.ts）。
  Next.js 14 から、themeColor は metadata ではなく viewport に書く決まりです。
*/
export const viewport: Viewport = {
  themeColor: PWA_THEME_COLOR,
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
        {/*
          Service Worker を登録する部品（画面には何も出さない。本番のビルドのときだけ登録する。packages/ui/src/ServiceWorkerRegister.tsx）。
          オフラインのときに、案内のページ（/offline）を出せるようにするためです（PWA。2026-11-29）。
        */}
        <ServiceWorkerRegister />
        <AmplifyClient>
          <header className="bg-navy text-white">
            <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-5 gap-y-1 px-4 py-2">
              <Link href="/" className="inline-flex min-h-11 items-center text-lg font-bold focus-visible:outline-3 focus-visible:outline-white">
                {SITE_NAME}
              </Link>
              {/* flex-wrap ＝ スマホ幅（375px）で入りきらないときは折り返す（横にはみ出さないように） */}
              <nav aria-label="サイトの案内" className="flex flex-wrap items-center gap-x-4 text-sm font-bold">
                <Link href="/about" className="inline-flex min-h-11 items-center hover:underline focus-visible:outline-3 focus-visible:outline-white">
                  運営者について
                </Link>
                <HeaderAuth />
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
        </AmplifyClient>
      </body>
    </html>
  );
}
