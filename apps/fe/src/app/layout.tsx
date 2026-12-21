/*
  ================================================================
  すべての画面に共通する「外枠」（ルートレイアウト）
  ================================================================
  <html> と <body> はここで1回だけ書き、各画面（page.tsx）は {children} の位置に入ります。
  上から順に「ヘッダー → 各画面の本文（<main>）→ フッター」と並べます。

  日本語のサイトなので lang="ja" にしています。
  lang は、ブラウザの読み上げ機能や、日本語用の文字の選び方・改行の位置に使われます。

  文字の種類（フォント）は、利用者のパソコン・スマホに入っている日本語のフォントを使います
  （globals.css の font-family）。Web フォントを読み込まないので、表示が速く、
  ビルド時にフォントをダウンロードする必要もありません。
*/

import type { Metadata, Viewport } from "next";

import { Suspense } from "react";

import { PWA_THEME_COLOR } from "@study-shiken/ui/pwa";
import { PullToRefresh } from "@study-shiken/ui/PullToRefresh";
import { JpPhrase } from "@study-shiken/ui/JpPhrase";
import { ServiceWorkerRegister } from "@study-shiken/ui/ServiceWorkerRegister";
import { BottomTabBar, type TabBarItem } from "@study-shiken/ui/BottomTabBar";
import { DisplayPrefsScript } from "@study-shiken/ui/DisplayPrefsScript";
import { GuestDataMigration } from "@study-shiken/ui/GuestDataMigration";

import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { HeaderPlaceholder } from "@/components/HeaderPlaceholder";
import { OG_TITLE, SEO_HOME_DESCRIPTION, SEO_HOME_TITLE, SEO_TITLE_SUFFIX, SHORT_NAME, SITE_NAME, SITE_ORIGIN, TAGLINE } from "@/lib/brand";

import "./globals.css";

/** 下のタブバーの中身（スマホ・タブレットの見た目のとき。docs/design/brand.md の 10-5 の表） */
const TAB_ITEMS: TabBarItem[] = [
  { href: "/", label: "ホーム", icon: "home" },
  { href: "/mock", label: "模擬試験", icon: "exam" },
  { href: "/practice", label: "練習", icon: "practice" },
  { href: "/single", label: "1問ずつ", icon: "single" },
  { href: "/mypage", label: "マイページ", icon: "user" },
];

/*
  metadata ＝ ページの題名（ブラウザのタブや検索結果に出る）や説明。
  title.default は、画面が自分で題名を決めていないとき（トップページなど）に使う題名です。
  title.template の %s には、各画面で決めた題名が入ります
  （例：「利用規約｜基本情報技術者試験｜スタディしけん」）。
  題名と説明は、検索される言葉（基本情報・科目B・無料・模試）を前に出しています（SEO。src/lib/seo.ts）。
  名前は src/lib/brand.ts から読みます（名前を変えるときに、1か所を直せば済むように）。

  ■ SNS でシェアされたときのカード（OGP と X の Twitter Card）
    openGraph … X・LINE・Facebook などが読む「カードの題名・説明」（og:title など）
    twitter   … X 用の設定。card: "summary_large_image" は「大きな画像のカード」
    画像（og:image・twitter:image）は、同じフォルダの opengraph-image.tsx・twitter-image.tsx から
    Next.js が自動で入れるので、ここには書きません。
    ここに書いた openGraph・twitter は、各ページで openGraph・twitter を書かない限り、すべてのページに引き継がれます
    （各ページは title だけを決めているので、どのページをシェアしても同じカードになる）。

  ■ metadataBase
    SNS は画像を「https:// から始まる完全な URL」で読みに来るので、画像の URL の頭に付けるサイトの URL です。
    本番の URL（SITE_ORIGIN）にしているので、dev のサイトで見ても、画像の URL は本番のものになります。
*/
export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: SEO_HOME_TITLE,
    template: `%s｜${SEO_TITLE_SUFFIX}`,
  },
  description: SEO_HOME_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "ja_JP",
    title: OG_TITLE,
    description: TAGLINE,
  },
  twitter: {
    card: "summary_large_image",
    title: OG_TITLE,
    description: TAGLINE,
  },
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

  viewportFit: "cover" ＝ iPhone の画面の切り欠き（上のカメラの部分や、下のホームバー）の下まで、ページを広げて描く指定です
  （2026-11-29 スマホのデザイン）。これを付けると、CSS の env(safe-area-inset-top / bottom / left / right) で
  「切り欠きに重なる幅」が分かるようになり、ヘッダー（Header.tsx）・解答画面の下の帯（ExamScreen.tsx）・左右の余白（globals.css）で、
  その分だけ空けられます。付けないと env() はいつも 0 になり、ホーム画面から開いたときに、下の帯がホームバーに重なることがあります。
  PC や切り欠きのない画面では env() が 0 なので、見た目は変わりません。
*/
export const viewport: Viewport = {
  themeColor: PWA_THEME_COLOR,
  viewportFit: "cover",
};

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
      {/*
        body を「縦に並べる flex」（flex flex-col）にし、高さを画面いっぱい以上（min-h-full）にしています。
        フッターの側に mt-auto（上の余白を、余っている分だけ取る）を付けているので、
        本文が短い画面（404 など）でも、フッターが画面の一番下に来ます。
      */}
      <body className="flex min-h-full flex-col">
        {/*
          Service Worker を登録する部品（画面には何も出さない。本番のビルドのときだけ登録する。packages/ui/src/ServiceWorkerRegister.tsx）。
          オフラインのときに、案内のページ（/offline）を出せるようにするためです（PWA。2026-11-29）。
        */}
        <ServiceWorkerRegister />
        {/*
          ゲストの記録の引き継ぎ（画面には何も出さない。2026-12-21。docs/spec/23-path-migration.md の PM-4）。
          前の住所（fe.study-shiken.com）の端末の記録（"kamokub:" で始まるもの。受験日・前回の結果・解答の途中・擬似言語の保存など）を、
          新しい住所を初めて開いたときに写す。本番の study-shiken.com のときだけ動く（packages/ui/src/GuestDataMigration.tsx）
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
          Header と Footer は今の URL（usePathname）を読む（解答画面では出さないため）ので、
          Cache Components の決まりに従って <Suspense> で囲んでいます（URL は、アクセスされるまで分からない値のため）。
          （以前はここを AmplifyClient で包み、Amplify の設定を読み込んでいました。Cloudflare 移行の CF-6 で、
          画面は API を /api/… で呼ぶ形になり、前もって設定することがなくなったので外しました）

          ヘッダーの fallback には、ヘッダーと同じ高さの帯を出す（届いたときに本文が押し下げられないように。
          2026-11-29 SEO の点検。理由は src/components/HeaderPlaceholder.tsx）
        */}
        <Suspense fallback={<HeaderPlaceholder />}>
          <Header />
        </Suspense>
        {children}
        <Suspense fallback={null}>
          <Footer />
        </Suspense>
        {/*
          下の浮いたタブバー（スマホ・タブレットの見た目のときだけ。packages/ui/src/BottomTabBar.tsx。2026-12-06 docs/design/brand.md の 10章）。
          中身はヘッダーの出題モードのうち、よく使う3つ（模擬試験・練習・1問ずつ）と、ホーム・マイページ。
          「擬似言語を動かす」・ログイン・ログアウトは、今までどおり「メニュー」の中（タブは5つまでにするため）。
          解答画面・結果の画面では出さない（その画面に付けた data-focus-screen の印を見て、CSS で隠す。packages/ui/src/mobile.css）。
          今の場所（usePathname）は BottomTabBar の中の <Suspense> で読むので、ここで囲む必要はない。
        */}
        <BottomTabBar items={TAB_ITEMS} />
      </body>
    </html>
  );
}
