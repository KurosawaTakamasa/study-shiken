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
import { HEADER_BRAND_LINK, HEADER_INNER, HEADER_NAV_LINK } from "@study-shiken/ui/header-styles";
import { JpPhrase } from "@study-shiken/ui/JpPhrase";
import { Logo } from "@study-shiken/ui/Logo";
import { ServiceWorkerRegister } from "@study-shiken/ui/ServiceWorkerRegister";
import { SiteFooter } from "@study-shiken/ui/SiteFooter";
import { BottomTabBar, type TabBarItem } from "@study-shiken/ui/BottomTabBar";
import { DisplayPrefsScript } from "@study-shiken/ui/DisplayPrefsScript";
import { GuestDataMigration } from "@study-shiken/ui/GuestDataMigration";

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

/**
 * ヘッダーのリンク。
 * inTabBar: true の項目は、スマホ・タブレットの見た目では、下のタブバー（TAB_ITEMS）にもあるので、ヘッダーでは隠す
 * （同じ行き先が上と下に2つ並ぶと、かえって迷うため）。
 */
const NAV: { href: string; label: string; inTabBar?: boolean }[] = [
  { href: "/mock", label: "模擬試験", inTabBar: true },
  { href: "/practice", label: "論点の練習", inTabBar: true },
  { href: "/single", label: "1問ずつ" }, // 1問ずつ解いて、すぐに正解と解説を見る（2026-11-30）
  { href: "/words", label: "用語", inTabBar: true }, // 用語を覚える（2026-11-29）
  { href: "/articles", label: "記事" },
  { href: "/record", label: "記録", inTabBar: true }, // この端末に残っている記録（localStorage）
];

/**
 * 下のタブバーの中身（スマホ・タブレットの見た目のときだけ。packages/ui/src/BottomTabBar.tsx。docs/design/brand.md の 10章の表）。
 * このサイトはログインがないので、マイページの代わりに、この端末の中の「記録」を右はしに置く。
 */
const TAB_ITEMS: TabBarItem[] = [
  { href: "/", label: "ホーム", icon: "home" },
  { href: "/mock", label: "模擬試験", icon: "exam" },
  { href: "/practice", label: "練習", icon: "practice" },
  { href: "/words", label: "用語", icon: "words" },
  { href: "/record", label: "記録", icon: "history" },
];

/**
 * ルートレイアウト。
 * LayoutProps<"/"> は Next.js 16 が自動で用意する型で、children（中に入る画面）を含みます。
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning ＝ <html> のクラス（表示の設定）は、読み込みの最初にスクリプトが付けるので、
    // サーバーで作った HTML と違っても React に警告させない（Next.js の説明 preventing-flash-before-hydration の「Themes」）
    <html lang="ja" className="h-full" suppressHydrationWarning>
      <head>
        {/* 表示の設定（スマートフォン｜PC・色）を、画面が描かれる前に <html> のクラスにする（packages/ui/src/display-prefs.ts） */}
        <DisplayPrefsScript />
      </head>
      <body className="flex min-h-full flex-col">
        {/*
          Service Worker を登録する部品（画面には何も出さない。本番のビルドのときだけ登録する。packages/ui/src/ServiceWorkerRegister.tsx）。
          オフラインのときに、案内のページ（/offline）を出せるようにするためです（PWA）。
        */}
        <ServiceWorkerRegister />
        {/*
          ゲストの記録の引き継ぎ（画面には何も出さない。2026-12-21。docs/spec/23-path-migration.md の PM-4）。
          前の住所（joho1.study-shiken.com）の端末の記録（joho1.guest-records.v1 など）を、新しい住所を初めて開いたときに写す。
          本番の study-shiken.com のときだけ動く（packages/ui/src/GuestDataMigration.tsx）
        */}
        <GuestDataMigration />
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
          <div className={`${HEADER_INNER} max-w-6xl`}>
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

              スマホ・タブレットの見た目（mob:。2026-12-06）では、タブバーにある項目（inTabBar）を隠し、残りの
              「1問ずつ」「記事」の2つだけを、ロゴの右の同じ段に並べる（ml-auto で右に寄せる）。
              ハンバーガーメニューにしなかった理由：残りが2つだけで、ロゴの横に入りきるため。メニューにすると、
              ボタンを押さないと見えず、ひと手間増える。リンクの名前と行き先は PC と同じなので、テストにも影響しない。
            */}
            <nav
              aria-label="メニュー"
              className="-mx-4 flex w-[calc(100%+2rem)] gap-x-1 overflow-x-auto px-1.5 pr-10 text-[15px] font-bold whitespace-nowrap [mask-image:linear-gradient(to_right,black_85%,transparent)] [scrollbar-width:none] sm:mx-0 sm:[mask-image:none] sm:w-auto sm:flex-wrap sm:gap-x-1 sm:overflow-visible sm:px-0 sm:pr-0 mob:mx-0 mob:ml-auto mob:w-auto mob:overflow-visible mob:px-0 mob:pr-0 mob:[mask-image:none]"
            >
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className={`${HEADER_NAV_LINK} shrink-0 ${n.inTabBar ? "mob:hidden" : ""}`}>
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        {children}
        {/* 下の浮いたタブバー（スマホ・タブレットの見た目のときだけ。解いている画面では出ない） */}
        <BottomTabBar items={TAB_ITEMS} />
        {/* フッター（packages/ui/src/SiteFooter.tsx。すべてのサイトで同じ形）。規約とポリシーは、入口のサイトにある共通の文書（src/lib/brand.ts） */}
        <SiteFooter
          siteName={SITE_NAME}
          examName={APP_NAME}
          portalHref={PORTAL_ORIGIN}
          examId="joho1"
          links={[
            { href: TERMS_URL, label: "利用規約", external: true },
            { href: PRIVACY_URL, label: "プライバシーポリシー", external: true },
          ]}
          disclaimer={DISCLAIMER}
          widthClass="max-w-6xl"
        />
      </body>
    </html>
  );
}
