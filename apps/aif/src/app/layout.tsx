/*
  ================================================================
  すべての画面に共通する「外枠」（ルートレイアウト）
  ================================================================
  上から「ヘッダー → 各画面の本文 → フッター」と並べます。日本語のサイトなので lang="ja"。
  見た目は基本情報のアプリ（apps/fe）にそろえています（同じ「スタディしけん」のサイトのため）。

  ログインは、スタディしけんの3つのサイトで共通のアカウントです（MX-7 後半）。
  Cloudflare 移行の CF-6 で、以前ここで全体を包んでいた AmplifyClient（Amplify の設定をする部品）はなくしました。
  新しいログインのしくみ（Better Auth）は、ブラウザが /api/auth/… を呼ぶだけで使え、前もって設定することがないためです
  （呼ぶ部品は packages/ui/src/api/。/api/… は src/app/api/[...path]/route.ts が API の Worker へ取り次ぐ）。
  ヘッダーの右側の「ログイン／マイページ・ログアウト」は、ブラウザ側の部品 HeaderAuth が出し分けます。

  2026-11-29 に aif.study-shiken.com で公開し、検索に載せることにしました（開発者の決定）。
  ログイン・マイページ・見直し・1問ずつのページは、利用者ごとの中身なので、それぞれのページで検索に載せない指定（noindex）をしています。
  問題の確認（reviewed）が済んで公開するとき（MX-9）に外します。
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

import { HeaderAuth } from "@/components/HeaderAuth";
import { MobileMenu } from "@/components/MobileMenu";
import { APP_DESCRIPTION, APP_NAME, DISCLAIMER, HEADER_SHORT_NAME, PORTAL_ORIGIN, PRIVACY_URL, SHORT_NAME, SITE_NAME, SITE_ORIGIN, TERMS_URL } from "@/lib/brand";

import "./globals.css";

/*
  metadata ＝ ページの題名や説明。title.template の %s には、各画面の題名が入る。
  ただし、検索に載せるページは src/lib/seo.ts の pageMetadata で「ページの題名｜スタディしけん」の形にしていて、この template は使わない
  （template の後ろだけで長く、検索結果で題名が切れるため。2026-11-29 の SEO の点検）。template は、ログインなど検索に載せないページのタブの題名に使う。
  metadataBase ＝ 正規の URL（canonical）などの頭に付けるドメイン。ページでは "/mock" のように書けばよい。
  openGraph ＝ SNS でリンクを共有したときに出る題名・説明。画像は src/app/opengraph-image.tsx（2026-11-29）。
*/
export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: `${APP_NAME}｜${SITE_NAME}`, template: `%s｜${APP_NAME}｜${SITE_NAME}` },
  description: APP_DESCRIPTION,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "ja_JP" },
  // X のカードを「大きな画像つき」にする（画像は src/app/twitter-image.tsx。2026-11-29 の SEO の対策）
  twitter: { card: "summary_large_image" },
  /*
    appleWebApp ＝ iPhone・iPad の Safari で「ホーム画面に追加」したときの設定（PWA。2026-11-29）。
    capable: true … ホーム画面から開いたとき、Safari のアドレスバーを出さず、アプリのように画面いっぱいで開く
    title … ホーム画面のアイコンの下に出る名前（manifest の short_name と同じ）
    statusBarStyle: "default" … 画面のいちばん上（時計や電池の帯）を、ふつうの見た目にする
    アイコンは src/app/apple-icon.png を Next.js が自動で <head> に書きます。
  */
  appleWebApp: { capable: true, title: SHORT_NAME, statusBarStyle: "default" },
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

/** ヘッダーのリンク */
const NAV = [
  { href: "/mock", label: "模擬試験" },
  { href: "/practice", label: "分野別の練習" },
  { href: "/single", label: "1問ずつ" }, // ログインした人だけが使える（ゲストにはログインの案内を出す）
  { href: "/articles", label: "解説記事" }, // 2026-11-29 の SEO の対策 C
];

/** 下のタブバーの中身（スマホ・タブレットの見た目のとき。docs/design/brand.md の 10章の表） */
const TAB_ITEMS: TabBarItem[] = [
  { href: "/", label: "ホーム", icon: "home" },
  { href: "/mock", label: "模擬試験", icon: "exam" },
  { href: "/practice", label: "練習", icon: "practice" },
  { href: "/articles", label: "記事", icon: "article" },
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
    <html lang="ja" className="h-full" suppressHydrationWarning>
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
          ヘッダー。スマホ（640px 未満）と PC で形を変えます（2026-11-29 開発者の依頼「スマホではスマホのデザインに。PC はそのまま」）。
            PC   … サイトの名前・リンクの並び・ログインまわりを1段に並べる（今までどおり）
            スマホ … サイトの名前と「メニュー」ボタンの1段だけ。リンクはメニューの中（src/components/MobileMenu.tsx）
          max-sm: ＝ 640px 未満の幅でだけ効く Tailwind の書き方。sm:hidden ＝ 640px 以上で隠す。
          こうして「スマホだけ」の決まりを分けておくと、PC の見た目は1画素も変わりません。
          relative ＝ メニュー（absolute）を、ヘッダーのすぐ下に重ねる基準にするため。
          pt-[env(safe-area-inset-top)] ＝ iPhone の画面の上の切り欠き（時計の帯）の高さだけ空ける（PWA でホーム画面から開いたときのため。
          切り欠きのない画面や PC では 0 なので、見た目は変わらない）。
          site-header ＝ 紺から少し深い紺へ変わる帯（packages/ui/src/brand.css）。中の部品の見た目は packages/ui/src/header-styles.ts で、
          すべてのサイトとそろえている（2026-12-05 docs/design/brand.md）。
        */}
        <header className="site-header relative pt-[env(safe-area-inset-top)]">
          {/* flex-wrap ＝ 入りきらないときは折り返す（スマホ幅で横にはみ出さないように） */}
          <div className={`${HEADER_INNER} max-w-5xl max-sm:flex-nowrap max-sm:gap-x-3`}>
            {/*
              ロゴ（シンボル＋「スタディしけん」＋試験の名前。packages/ui/src/Logo.tsx）。トップへのリンク。
              スマホ幅では名前を少し小さく（15px）して、右の「メニュー」ボタンと並んでも、名前が言葉の途中で折れないようにする（2026-11-30）
            */}
            <Link href="/" className={HEADER_BRAND_LINK}>
              <Logo tone="onDark" siteName={SITE_NAME} examName={APP_NAME} examNameShort={HEADER_SHORT_NAME} />
            </Link>
            {/* mob:hidden ＝ スマホ・タブレットの見た目では隠す（リンクは下のタブバーとメニューの中。2026-12-06 docs/design/brand.md の 10章） */}
            <nav aria-label="出題モード" className="flex gap-1 text-[15px] font-bold mob:hidden">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className={HEADER_NAV_LINK}>
                  {n.label}
                </Link>
              ))}
            </nav>
            {/* ml-auto ＝ 右に寄せる。スマホ幅で入りきらないときは、折り返して次の行に出る */}
            <div className="ml-auto text-[15px] font-bold mob:hidden">
              <HeaderAuth />
            </div>
            {/* スマホ・タブレットの見た目だけの「メニュー」ボタン（PC の見た目では出ない） */}
            <MobileMenu nav={NAV} />
          </div>
        </header>
        {children}
        {/*
          下の浮いたタブバー（スマホ・タブレットの見た目のときだけ。packages/ui/src/BottomTabBar.tsx。2026-12-06）。
          中身は、ヘッダーのリンクのうち、よく使うもの＋マイページ。「1問ずつ」とログインまわりはメニューの中に残す（タブは5つまでにするため）。
        */}
        <BottomTabBar items={TAB_ITEMS} />
        {/* フッター（packages/ui/src/SiteFooter.tsx。すべてのサイトで同じ形）。規約とポリシーは、入口のサイトにある共通の文書（src/lib/brand.ts） */}
        <SiteFooter
          siteName={SITE_NAME}
          examName={APP_NAME}
          portalHref={PORTAL_ORIGIN}
          examId="aif"
          links={[
            { href: TERMS_URL, label: "利用規約", external: true },
            { href: PRIVACY_URL, label: "プライバシーポリシー", external: true },
          ]}
          disclaimer={DISCLAIMER}
        />
      </body>
    </html>
  );
}
