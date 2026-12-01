/*
  ================================================================
  すべての画面に共通する「外枠」（ルートレイアウト）
  ================================================================
  上から「ヘッダー → 各画面の本文 → フッター」と並べます。日本語のサイトなので lang="ja"。
  見た目は AWS AI のアプリ（apps/aif/src/app/layout.tsx）にそろえています（同じ「スタディしけん」のサイトのため）。

  ■ ログインはない
    情報Ⅰのアプリは、ゲストだけで公開します（docs/spec/12-joho1.md 0章）。
    そのため、AWS AI のアプリにある AmplifyClient（ログインのしくみ）と、ヘッダーの「ログイン」は入れていません。

  ■ 公開の前は、サイト全体を検索に載せない
    src/lib/brand.ts の SITE_PUBLIC が false のあいだは、すべてのページに noindex（検索結果に出さない印）を付けます。
    ここ（いちばん外側の metadata）に書くと、自分で robots を書いていないすべてのページに効きます。
    robots.txt では読むことを止めていません。止めると、検索エンジンがこの noindex の印を読めなくなるためです（src/app/robots.ts）。
*/

import type { Metadata, Viewport } from "next";
import Link from "next/link";

import { PWA_THEME_COLOR } from "@study-shiken/ui/pwa";
import { PullToRefresh } from "@study-shiken/ui/PullToRefresh";
import { JpPhrase } from "@study-shiken/ui/JpPhrase";
import { ServiceWorkerRegister } from "@study-shiken/ui/ServiceWorkerRegister";

import { APP_DESCRIPTION, APP_NAME, DISCLAIMER, PORTAL_ORIGIN, PRIVACY_URL, SHORT_NAME, SITE_NAME, SITE_ORIGIN, SITE_PUBLIC, TERMS_URL } from "@/lib/brand";

import "./globals.css";

/*
  metadata ＝ ページの題名や説明。title.template の %s には、各画面の題名が入る。
  metadataBase ＝ 正規の URL（canonical）などの頭に付けるドメイン。ページでは "/mock" のように書けばよい。
  openGraph ＝ SNS でリンクを共有したときに出る題名・説明。画像は src/app/opengraph-image.tsx。
  robots ＝ 公開の前（SITE_PUBLIC が false）だけ、検索に載せない（index: false）・リンクもたどらなくてよい（follow: false）。
*/
export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: `${APP_NAME}｜${SITE_NAME}`, template: `%s｜${APP_NAME}｜${SITE_NAME}` },
  description: APP_DESCRIPTION,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "ja_JP" },
  twitter: { card: "summary_large_image" },
  // iPhone・iPad の Safari で「ホーム画面に追加」したときの設定（AWS AI のアプリと同じ）
  appleWebApp: { capable: true, title: SHORT_NAME, statusBarStyle: "default" },
  ...(SITE_PUBLIC ? {} : { robots: { index: false, follow: false } }),
};

/*
  viewport ＝ スマホでの表示のしかたの設定。themeColor ＝ スマホのブラウザの上の帯の色（ヘッダーと同じ紺色）。
*/
export const viewport: Viewport = {
  themeColor: PWA_THEME_COLOR,
};

/** ヘッダーのリンク */
const NAV = [
  { href: "/mock", label: "模擬試験" },
  { href: "/practice", label: "論点の練習" },
  { href: "/single", label: "1問ずつ" }, // 1問ずつ解いて、すぐに正解と解説を見る（2026-11-30）
  { href: "/words", label: "用語" }, // 用語を覚える（2026-11-29）
  { href: "/articles", label: "記事" },
  { href: "/record", label: "記録" }, // この端末に残っている記録（localStorage）
];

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
          オフラインのときに、案内のページ（/offline）を出せるようにするためです（PWA）。
        */}
        <ServiceWorkerRegister />
        {/* iPhone の Safari で、日本語を文節の切れ目で折り返すための部品（画面には何も出さない。packages/ui/src/JpPhrase.tsx） */}
        <JpPhrase />
        {/*
          スマホで、ページのいちばん上で下へ引っぱって離すと、読み込み直す部品（packages/ui/src/PullToRefresh.tsx。2026-11-30）。
          ホーム画面に追加したアプリやアプリ内ブラウザには、ブラウザの「引っぱって更新」がないためです。解いている途中なら、先に確認します。
        */}
        <PullToRefresh />
        <header className="bg-navy text-white">
          {/* flex-wrap ＝ 入りきらないときは折り返す（スマホ幅で横にはみ出さないように） */}
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2">
            <Link href="/" className="flex flex-col py-1 leading-tight focus-visible:outline-3 focus-visible:outline-white">
              <span className="text-xs">{SITE_NAME}</span>
              <span className="font-bold">{APP_NAME}</span>
            </Link>
            {/*
              スマホの幅では、メニューを1行にして、入りきらない分は横に動かして見る（2026-12-01 UI の見直し）。
              折り返すと「記録」だけが2行めに残り、ヘッダーが高くなって落ち着かないため。
              -mx-4 と px-4 ＝ 画面の端までスクロールできるようにしつつ、最初の文字の位置は見出しとそろえる。
              mask-image ＝ 右の端を少しずつ透明にして、「まだ右に続きがある」ことを伝える（pr-10 で、最後の項目は透明の外まで動かせる）。
              [scrollbar-width:none] ＝ スクロールバーを隠す（指で横に動かせば分かるので、帯が出ないほうがすっきりする）。
              PC の幅（sm 以上）では、今までどおり横に並べる。
            */}
            <nav
              aria-label="メニュー"
              className="-mx-4 flex w-[calc(100%+2rem)] gap-x-5 overflow-x-auto px-4 pr-10 text-[15px] font-bold whitespace-nowrap [mask-image:linear-gradient(to_right,black_85%,transparent)] [scrollbar-width:none] sm:mx-0 sm:[mask-image:none] sm:w-auto sm:flex-wrap sm:gap-x-4 sm:overflow-visible sm:px-0 sm:pr-0"
            >
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="inline-flex min-h-11 shrink-0 items-center opacity-90 hover:underline hover:opacity-100 focus-visible:outline-3 focus-visible:outline-white">
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        {children}
        <footer className="mt-auto border-t border-line bg-white">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 text-xs text-sub">
            {/* 入口のサイトへ（試験を選ぶページ）。ほかの試験の対策サイトも見られるように、いちばん上に目立たせて置く */}
            <p className="mb-3">
              <a
                href={PORTAL_ORIGIN}
                className="inline-flex min-h-11 items-center text-sm font-bold text-navy underline underline-offset-4 hover:no-underline"
                data-testid="portal-link"
              >
                {SITE_NAME}のトップ（ほかの試験を選ぶ）
              </a>
            </p>
            <p>{DISCLAIMER}</p>
            {/* 規約とポリシーは、すべてのサイトで共通の文書（入口のサイトに置いている。src/lib/brand.ts） */}
            <p className="mt-2 flex flex-wrap gap-x-4">
              <a href={TERMS_URL} className="underline underline-offset-4 hover:no-underline">
                利用規約
              </a>
              <a href={PRIVACY_URL} className="underline underline-offset-4 hover:no-underline">
                プライバシーポリシー
              </a>
            </p>
            <p className="mt-2">© 2026 {SITE_NAME}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
