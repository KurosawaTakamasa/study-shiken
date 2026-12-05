/*
  ================================================================
  すべての画面に共通する「外枠」（ルートレイアウト）
  ================================================================
  上から「ヘッダー → 各画面の本文 → フッター」と並べます。日本語のサイトなので lang="ja"。
  見た目は AWS AI のアプリ（apps/aif）にそろえています（同じ「スタディしけん」のサイトのため）。
  このアプリはログインなしで使う形なので（docs/spec/11-biology.md 0章）、ヘッダーにログインの部品はありません。

  ■ 公開の前は、サイト全体を検索に載せない（noindex）
    src/lib/brand.ts の INDEXABLE が false の間は、すべてのページに <meta name="robots" content="noindex, nofollow"> を付けます。
    （画像などにも、next.config.ts で X-Robots-Tag のヘッダーを付けています）
*/

import type { Metadata, Viewport } from "next";
import Link from "next/link";

import { PWA_THEME_COLOR } from "@study-shiken/ui/pwa";
import { PullToRefresh } from "@study-shiken/ui/PullToRefresh";
import { HEADER_BRAND_LINK, HEADER_INNER, HEADER_NAV_LINK } from "@study-shiken/ui/header-styles";
import { JpPhrase } from "@study-shiken/ui/JpPhrase";
import { Logo } from "@study-shiken/ui/Logo";
import { ServiceWorkerRegister } from "@study-shiken/ui/ServiceWorkerRegister";
import { SiteFooter } from "@study-shiken/ui/SiteFooter";

import { APP_DESCRIPTION, APP_NAME, DISCLAIMER, INDEXABLE, PORTAL_ORIGIN, PRIVACY_URL, SHORT_NAME, SITE_NAME, SITE_ORIGIN, TERMS_URL } from "@/lib/brand";

import "./globals.css";

/*
  metadata ＝ ページの題名や説明。title.template の %s には、各画面の題名が入る。
    後ろに付けるのはアプリの名前「｜高校生物 演習」だけにしている（2026-11-29 の SEO の点検）。
    検索結果の題名は全角で約30字をこえると後ろが切れるので、検索される言葉（「生物基礎」「○○とは」など）を前に置き、
    後ろの決まった文は短くするためです。サイトの名前「スタディしけん」は og:site_name と構造化データの WebSite で伝えます。
  metadataBase ＝ 正規の URL（canonical）などの頭に付けるドメイン。
  robots ＝ 検索に載せるかどうか（公開の前は、index: false ＝ 検索結果に出さない、follow: false ＝ リンクもたどらない）。
*/
export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: `${APP_NAME}｜${SITE_NAME}`, template: `%s｜${APP_NAME}` },
  description: APP_DESCRIPTION,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "ja_JP" },
  twitter: { card: "summary_large_image" },
  // iPhone・iPad で「ホーム画面に追加」したときの設定（PWA。apps/aif と同じ）
  appleWebApp: { capable: true, title: SHORT_NAME, statusBarStyle: "default" },
  ...(INDEXABLE ? {} : { robots: { index: false, follow: false } }),
};

/* スマホのブラウザの上の帯の色（ヘッダーと同じ紺色。PWA。色は packages/ui/src/pwa.ts） */
export const viewport: Viewport = {
  themeColor: PWA_THEME_COLOR,
};

/** ヘッダーのリンク */
const NAV = [
  { href: "/mock", label: "模擬試験" },
  { href: "/practice", label: "章別の練習" },
  { href: "/single", label: "1問ずつ" }, // 1問ずつ解いて、すぐに正解と解説を見る（2026-11-30）
  { href: "/words", label: "用語" }, // 用語を覚える（カード・4択クイズ。2026-11-29）
  { href: "/articles", label: "記事" }, // 解説記事（2026-11-29）
  { href: "/history", label: "記録" }, // この端末の中の記録（localStorage）
];

/**
 * ルートレイアウト。
 * LayoutProps<"/"> は Next.js 16 が自動で用意する型で、children（中に入る画面）を含みます。
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full">
      <body className="flex min-h-full flex-col">
        {/* Service Worker を登録する部品（画面には何も出さない。本番のビルドのときだけ。PWA のオフラインの案内のため） */}
        <ServiceWorkerRegister />
        {/* iPhone の Safari で、日本語を文節の切れ目で折り返すための部品（画面には何も出さない。packages/ui/src/JpPhrase.tsx） */}
        <JpPhrase />
        {/*
          スマホで、ページのいちばん上で下へ引っぱって離すと、読み込み直す部品（packages/ui/src/PullToRefresh.tsx。2026-11-30）。
          ホーム画面に追加したアプリやアプリ内ブラウザには、ブラウザの「引っぱって更新」がないためです。解いている途中なら、先に確認します。
        */}
        <PullToRefresh />
        {/*
          site-header ＝ 紺から少し深い紺へ変わる帯（packages/ui/src/brand.css）。中の部品の見た目は packages/ui/src/header-styles.ts で、
          すべてのサイトとそろえている（2026-12-05 docs/design/brand.md）。
        */}
        <header className="site-header">
          {/* flex-wrap ＝ 入りきらないときは折り返す（スマホ幅で横にはみ出さないように） */}
          <div className={`${HEADER_INNER} max-w-5xl`}>
            {/*
              ロゴ（シンボル＋「スタディしけん」＋試験の名前。packages/ui/src/Logo.tsx）。トップへのリンク。
              このサイトのヘッダーには「メニュー」ボタンがなく、横に余裕があるので、スマホでも「スタディしけん」の文字を出す（compactOnMobile={false}）
            */}
            <Link href="/" className={HEADER_BRAND_LINK}>
              <Logo tone="onDark" siteName={SITE_NAME} examName={APP_NAME} compactOnMobile={false} />
            </Link>
            {/*
              スマホの幅では、メニューを1行にして、入りきらない分は横に動かして見る（2026-12-01 UI の見直し）。
              折り返すと「記録」だけが2行めに残り、ヘッダーが高くなって落ち着かないため。
              -mx-4 と px-1.5 ＝ 画面の端までスクロールできるようにしつつ、最初の文字の位置をロゴとそろえる（リンクの内側の余白 px-2.5 と足して 16px）。
              mask-image ＝ 右の端を少しずつ透明にして、「まだ右に続きがある」ことを伝える（pr-10 で、最後の項目は透明の外まで動かせる）。
              [scrollbar-width:none] ＝ スクロールバーを隠す（指で横に動かせば分かるので、帯が出ないほうがすっきりする）。
              PC の幅（sm 以上）では、今までどおり横に並べる。
            */}
            <nav
              aria-label="出題モード"
              className="-mx-4 flex w-[calc(100%+2rem)] gap-x-1 overflow-x-auto px-1.5 pr-10 text-[15px] font-bold whitespace-nowrap [mask-image:linear-gradient(to_right,black_85%,transparent)] [scrollbar-width:none] sm:mx-0 sm:[mask-image:none] sm:w-auto sm:flex-wrap sm:gap-x-1 sm:overflow-visible sm:px-0 sm:pr-0"
            >
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className={`${HEADER_NAV_LINK} shrink-0`}>
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        {children}
        {/* フッター（packages/ui/src/SiteFooter.tsx。すべてのサイトで同じ形）。規約とポリシーは、入口のサイトにある共通の文書（src/lib/brand.ts） */}
        <SiteFooter
          siteName={SITE_NAME}
          examName={APP_NAME}
          portalHref={PORTAL_ORIGIN}
          links={[
            { href: TERMS_URL, label: "利用規約", external: true },
            { href: PRIVACY_URL, label: "プライバシーポリシー", external: true },
          ]}
          disclaimer={DISCLAIMER}
          widthClass="max-w-5xl"
        />
      </body>
    </html>
  );
}
