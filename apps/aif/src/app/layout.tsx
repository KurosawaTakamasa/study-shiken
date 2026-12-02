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
import { JpPhrase } from "@study-shiken/ui/JpPhrase";
import { ServiceWorkerRegister } from "@study-shiken/ui/ServiceWorkerRegister";

import { HeaderAuth } from "@/components/HeaderAuth";
import { MobileMenu } from "@/components/MobileMenu";
import { APP_DESCRIPTION, APP_NAME, DISCLAIMER, PORTAL_ORIGIN, PRIVACY_URL, SHORT_NAME, SITE_NAME, SITE_ORIGIN, TERMS_URL } from "@/lib/brand";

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
        */}
        <header className="relative bg-navy pt-[env(safe-area-inset-top)] text-white">
          {/* flex-wrap ＝ 入りきらないときは折り返す（スマホ幅で横にはみ出さないように） */}
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2 max-sm:flex-nowrap max-sm:gap-x-3">
            <Link href="/" className="flex min-w-0 flex-col py-1 leading-tight focus-visible:outline-3 focus-visible:outline-white">
              <span className="text-xs">{SITE_NAME}</span>
              {/* スマホ幅では少し小さく（15px）して、右の「メニュー」ボタンと並んでも、名前が言葉の途中で折れないようにする（2026-11-30） */}
              <span className="font-bold max-sm:text-[15px]">{APP_NAME}</span>
            </Link>
            <nav aria-label="出題モード" className="flex gap-4 text-[15px] font-bold max-sm:hidden">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="inline-flex min-h-11 items-center hover:underline focus-visible:outline-3 focus-visible:outline-white">
                  {n.label}
                </Link>
              ))}
            </nav>
            {/* ml-auto ＝ 右に寄せる。スマホ幅で入りきらないときは、折り返して次の行に出る */}
            <div className="ml-auto text-[15px] font-bold max-sm:hidden">
              <HeaderAuth />
            </div>
            {/* スマホだけの「メニュー」ボタン（PC では出ない） */}
            <MobileMenu nav={NAV} />
          </div>
        </header>
        {children}
        <footer className="mt-auto border-t border-line bg-white">
          <div className="mx-auto w-full max-w-5xl px-4 py-6 text-xs text-sub">
            {/* 入口のサイトへ（試験を選ぶページ。2026-11-29）。ほかの試験の対策サイトも見られるように、いちばん上に目立たせて置く */}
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
