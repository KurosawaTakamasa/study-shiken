/*
  ================================================================
  入口のサイト（study-shiken.com）のすべての画面に共通する外枠（ルートレイアウト）
  ================================================================
  上から「ヘッダー → 各画面の本文 → フッター」と並べます。日本語のサイトなので lang="ja"。
  見た目は基本情報のアプリ（apps/fe）にそろえています（紺色のヘッダー。docs/design/guidelines.md）。

  ほとんどのページは、だれが見ても同じ内容の静的なページです。
  2026-11-29 から、ログイン（基本情報・AWS 認定と共通のアカウント）と、試験ごとの状況が分かるマイページ（/mypage）を足しました
  （docs/spec/10-multi-exam.md 9-11）。ヘッダーの右側の「ログイン／マイページ・ログアウト」は、ブラウザ側の部品 HeaderAuth が出し分けます。
  以前は、全体を AmplifyClient（Amplify の接続先を設定する部品）で包んでいましたが、Cloudflare 移行の CF-6 で、
  ログインのしくみを API の Worker（Better Auth）に移したので、外しました。新しいしくみは設定が要らず、
  ブラウザはこのサイトの /api/auth/… を呼ぶだけです（src/app/api/[...path]/route.ts が API へ取り次ぐ）。
  ログイン状態はブラウザでしか分からないので、サーバーで作る HTML（静的なページ）はゲストと同じ形のままです。
*/

import type { Metadata, Viewport } from "next";
import {Suspense} from "react";
import {ExamFrame} from "@/components/ExamFrame";
import {SmeHeader,SmeFooter} from "@/components/SmeFrame";
import Link from "next/link";

import { PWA_THEME_COLOR } from "@study-shiken/ui/pwa";
import { PullToRefresh } from "@study-shiken/ui/PullToRefresh";
import { BottomTabBar, type TabBarItem } from "@study-shiken/ui/BottomTabBar";
import { DisplayPrefsScript } from "@study-shiken/ui/DisplayPrefsScript";
import { HEADER_BRAND_LINK, HEADER_INNER, HEADER_NAV_LINK } from "@study-shiken/ui/header-styles";
import { JpPhrase } from "@study-shiken/ui/JpPhrase";
import { Logo } from "@study-shiken/ui/Logo";
import { ServiceWorkerRegister } from "@study-shiken/ui/ServiceWorkerRegister";
import { SiteFooter } from "@study-shiken/ui/SiteFooter";

import { HeaderAuth } from "@/components/HeaderAuth";
import { MobileMenu } from "@/components/MobileMenu";
import { DISCLAIMER, LEGAL_LINKS, SITE_NAME, SITE_ORIGIN, TAGLINE } from "@/lib/brand";
import { HOME_TITLE } from "@/lib/seo";

import "./globals.css";

/*
  metadata ＝ ページの題名や説明。
  metadataBase ＝ 正規の URL や画像の URL の頭に付けるドメイン（ページでは "/about" のように書けばよくなる）。
  title.template の %s には、各画面の題名が入る。
*/
export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  // default ＝ トップの題名（src/lib/seo.ts の HOME_TITLE。2026-11-29 の SEO の点検で、4つの試験に合わせて短くした）
  title: { default: HOME_TITLE, template: `%s｜${SITE_NAME}` },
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

/**
 * スマホのメニュー（MobileMenu）に並べるリンク。PC のヘッダーの「運営者について」と同じ。
 * ログイン・マイページ・ログアウトは、ログイン状態で変わるので、MobileMenu の中で出し分ける。
 */
const NAV = [{ href: "/about", label: "運営者について" }];

/**
 * 下のタブバーの中身（docs/design/brand.md の 10章の表）。
 *   試験 … トップの「試験を選ぶ」（#home-goal。全部の試験の小さなカードの一覧の見出し。2026-12-13 までは「目的から選ぶ」の見出しで、行き先の id は同じ）
 *   お知らせ … トップのいちばん下のお知らせ（#home-news）。入口のサイトには記事の一覧のページがないので、
 *             記事のかわりに、新しい試験や機能の公開を知らせるお知らせを近道にする
 *   match: [] ＝ ページの中の場所へのリンクなので、「選ばれている」形にはしない（いつもホームが選ばれた形になる）
 */
const TAB_ITEMS: TabBarItem[] = [
  { href: "/", label: "ホーム", icon: "home" },
  { href: "/#home-goal", label: "試験", icon: "grid" },
  { href: "/#home-news", label: "お知らせ", icon: "bell" },
  { href: "/mypage", label: "マイページ", icon: "user" },
];

/**
 * ルートレイアウト。
 * LayoutProps<"/"> は Next.js 16 が自動で用意する型で、children（中に入る画面）を含みます。
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning ＝ <html> のクラス（表示の設定）は、読み込みの最初にスクリプトが付けるので、
    // サーバーで作った HTML と違っても React に警告させない（Next.js の説明 preventing-flash-before-hydration の「Themes」）
    // data-scroll-behavior="smooth" ＝ トップのページの中の移動はなめらかにする（globals.css）が、ページを移るときは
    // Next.js にいったん止めてもらい、すぐに移るようにする印（Next.js 16 の説明 upgrading/version-16 の Scroll Behavior Override。2026-12-06 G-3）
    <html lang="ja" className="h-full" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        {/* 表示の設定（スマートフォン｜PC・色）を、画面が描かれる前に <html> のクラスにする（packages/ui/src/display-prefs.ts） */}
        <DisplayPrefsScript />
      </head>
      <body className="flex min-h-full flex-col">
        {/*
          Service Worker を登録する部品（画面には何も出さない。本番のビルドのときだけ登録する。packages/ui/src/ServiceWorkerRegister.tsx）。
          オフラインのときに、案内のページ（/offline）を出せるようにするためです（PWA。2026-11-29）。
        */}
        <ServiceWorkerRegister />
        {/* iPhone の Safari で、日本語を文節の切れ目で折り返すための部品（画面には何も出さない。packages/ui/src/JpPhrase.tsx） */}
        <JpPhrase />
        {/*
          スマホで、ページのいちばん上で下へ引っぱって離すと、読み込み直す部品（packages/ui/src/PullToRefresh.tsx。2026-11-30）。
          ホーム画面に追加したアプリやアプリ内ブラウザには、ブラウザの「引っぱって更新」がないためです。解いている途中なら、先に確認します。
        */}
        <PullToRefresh />
        {/*
          relative ＝ スマホのメニュー（MobileMenu。absolute でヘッダーのすぐ下に重ねて出す）の位置の基準にするため。
          PC の見た目は変わらない。
          safe-x ＝ ホーム画面から開いたときに、iPhone を横にしたときの切り欠き（ノッチ）とヘッダーの文字が重ならないようにする（globals.css）。
        */}
        {/*
          site-header ＝ 紺から少し深い紺へ変わる帯（packages/ui/src/brand.css）。中の部品の見た目は packages/ui/src/header-styles.ts で、
          すべてのサイトとそろえている（2026-12-05 docs/design/brand.md）。
        */}
        <Suspense fallback={null}><ExamFrame exam={<SmeHeader/>}><header className="site-header safe-x relative">
          <div className={`${HEADER_INNER} max-w-5xl justify-between`}>
            {/* ロゴ（シンボル＋「スタディしけん」。packages/ui/src/Logo.tsx）。入口のサイトなので、試験の名前は添えない */}
            <Link href="/" className={HEADER_BRAND_LINK}>
              <Logo tone="onDark" size="lg" siteName={SITE_NAME} />
            </Link>
            {/*
              PC の見た目のときのリンクの並び。スマホ・タブレットの見た目では隠して（mob:hidden）、かわりに MobileMenu と下のタブバーを出す
              （スマホでは、ログインしているとヘッダーが2段になっていたため。2026-11-29。タブレットも 2026-12-06 からスマホと同じ形）。
            */}
            <nav aria-label="サイトの案内" className="flex flex-wrap items-center gap-x-2 text-sm font-bold mob:hidden">
              <Link href="/about" className={HEADER_NAV_LINK}>
                運営者について
              </Link>
              <HeaderAuth />
            </nav>
            {/* スマホ・タブレットの見た目だけのメニューボタンとメニュー。「ホーム画面に追加」のボタンもこの中 */}
            <MobileMenu nav={NAV} />
          </div>
        </header></ExamFrame></Suspense>
        {children}
        {/*
          下の浮いたタブバー（スマホ・タブレットの見た目のときだけ。packages/ui/src/BottomTabBar.tsx。2026-12-06）。
          ハンバーガーメニューは残す（ログイン・ログアウト・ホーム画面に追加など、タブに入りきらない項目があるため）。
        */}
        <Suspense fallback={null}><ExamFrame exam={<SmeFooter/>}><BottomTabBar items={TAB_ITEMS} />
        {/*
          フッター（packages/ui/src/SiteFooter.tsx。すべてのサイトで同じ形）。入口のサイト自身なので「トップ（ほかの試験を選ぶ）」のリンクは出さない。
          safe-bottom ＝ ホーム画面から開いたときに、iPhone の画面の下の帯（ホームバー）と重ならないようにする（globals.css）
        */}
        <SiteFooter
          siteName={SITE_NAME}
          className="safe-bottom"
          links={[{ href: "/about", label: "運営者について" }, ...LEGAL_LINKS.map((l) => ({ ...l, external: true }))]}
          disclaimer={DISCLAIMER}
        />
      </ExamFrame></Suspense>
      </body>
    </html>
  );
}
