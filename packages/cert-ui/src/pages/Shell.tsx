/*
  ================================================================
  CertShell：画面の外枠（ヘッダー・フッター・PWA の部品）と、サイト全体の metadata（AWS 認定 CLF・SAA で共通）
  ================================================================
  各アプリの src/app/layout.tsx から使います。中身は AWS AI のアプリの layout.tsx（apps/aif/src/app/layout.tsx）と同じ形で、
  サイトの名前・URL・説明を、サイトの設定（../site.ts の CertSite）から入れるところだけが違います（AWS-8）。

  ■ 公開の前は、サイト全体を検索に載せない（noindex）
    サイトの設定の indexable が false の間は、すべてのページに <meta name="robots" content="noindex, nofollow"> を付けます
    （layoutMetadata の robots。ページ側で robots を書かない限り、レイアウトの値がそのまま使われる）。
    公開の手前で止める決まり（docs/spec/13-aws-clf-saa.md 1章）のためです。高校生物のアプリ（apps/bio）と同じ形です。
    ページで pageMetadata を使っても robots は上書きしないので、noindex は残ります。

  ■ ヘッダー（スマホと PC で形を変える。AWS AI と同じ）
    PC   … サイトの名前・リンクの並び・ログインまわりを1段に並べる
    スマホ … サイトの名前と「メニュー」ボタンの1段だけ。リンクはメニューの中（../components/MobileMenu.tsx）
    max-sm: ＝ 640px 未満の幅でだけ効く Tailwind の書き方。sm:hidden ＝ 640px 以上で隠す。
*/

import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { BottomTabBar, type TabBarItem } from "@study-shiken/ui/BottomTabBar";
import { DisplayPrefsScript } from "@study-shiken/ui/DisplayPrefsScript";
import { HEADER_BRAND_LINK, HEADER_INNER, HEADER_NAV_LINK } from "@study-shiken/ui/header-styles";
import { JpPhrase } from "@study-shiken/ui/JpPhrase";
import { Logo } from "@study-shiken/ui/Logo";
import { PullToRefresh } from "@study-shiken/ui/PullToRefresh";
import { PWA_THEME_COLOR } from "@study-shiken/ui/pwa";
import { ServiceWorkerRegister } from "@study-shiken/ui/ServiceWorkerRegister";
import { SiteFooter } from "@study-shiken/ui/SiteFooter";

import { HeaderAuth } from "../components/HeaderAuth";
import { MobileMenu } from "../components/MobileMenu";
import { DISCLAIMER, privacyUrl, SITE_NAME, termsUrl, type CertSite } from "../site";

/**
 * サイト全体の metadata（各アプリの layout.tsx の export const metadata に使う）。
 *
 * title.template の %s には、各画面の題名が入る（ログインなど、検索に載せないページのタブの題名に使う）。
 * metadataBase ＝ 正規の URL（canonical）などの頭に付けるドメイン。ページでは "/mock" のように書けばよい。
 * appleWebApp ＝ iPhone・iPad の Safari で「ホーム画面に追加」したときの設定（PWA）。
 * robots ＝ 検索に載せるかどうか（公開の前は index: false ＝ 検索結果に出さない、follow: false ＝ リンクもたどらない）。
 *
 * @param site サイトの設定
 * @returns Next.js の metadata
 */
export function layoutMetadata(site: CertSite): Metadata {
  return {
    metadataBase: new URL(site.siteOrigin),
    title: { default: `${site.appName}｜${SITE_NAME}`, template: `%s｜${site.appName}｜${SITE_NAME}` },
    description: site.description,
    openGraph: { siteName: SITE_NAME, type: "website", locale: "ja_JP" },
    twitter: { card: "summary_large_image" },
    appleWebApp: { capable: true, title: site.shortName, statusBarStyle: "default" },
    ...(site.indexable ? {} : { robots: { index: false, follow: false } }),
  };
}

/*
  viewport ＝ スマホでの表示のしかた。themeColor ＝ スマホのブラウザの上の帯の色（ヘッダーと同じ紺色。packages/ui/src/pwa.ts）。
  Next.js 14 から、themeColor は metadata ではなく viewport に書く決まりです。
*/
export const certViewport: Viewport = { themeColor: PWA_THEME_COLOR };

/** ヘッダーのリンク（解説記事は、記事を書く AWS-9 で足す） */
const NAV = [
  { href: "/mock", label: "模擬試験" },
  { href: "/practice", label: "分野別の練習" },
  { href: "/single", label: "1問ずつ" }, // ログインした人だけが使える（ゲストにはログインの案内を出す）
  // 解説記事の一覧（2026-12-03。CLF・SAA とも記事を持つので、共通のヘッダーに置く。
  // 検索エンジンはページの中のリンクをたどって記事を見つけるので、どのページからも記事へ行けるようにする）
  { href: "/articles", label: "解説記事" },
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
 * 画面の外枠（<html> と <body>、ヘッダー・フッター）。
 *
 * @param props.site サイトの設定
 * @param props.children 中に入る画面
 */
export function CertShell({ site, children }: { site: CertSite; children: ReactNode }) {
  return (
    // suppressHydrationWarning ＝ <html> のクラス（表示の設定）は、読み込みの最初にスクリプトが付けるので、
    // サーバーで作った HTML と違っても React に警告させない（Next.js の説明 preventing-flash-before-hydration の「Themes」）
    <html lang="ja" className="h-full" suppressHydrationWarning>
      <head>
        {/* 表示の設定（スマートフォン｜PC・色）を、画面が描かれる前に <html> のクラスにする（packages/ui/src/display-prefs.ts） */}
        <DisplayPrefsScript />
      </head>
      <body className="flex min-h-full flex-col">
        {/* Service Worker を登録する部品（本番のビルドのときだけ。オフラインの案内のページ /offline を出せるようにする） */}
        <ServiceWorkerRegister />
        {/* iPhone の Safari で、日本語を文節の切れ目で折り返すための部品（画面には何も出さない） */}
        <JpPhrase />
        {/* スマホで、ページのいちばん上で下へ引っぱって離すと、読み込み直す部品（解いている途中なら先に確認する） */}
        <PullToRefresh />
        {/*
          pt-[env(safe-area-inset-top)] ＝ iPhone の画面の上の切り欠き（時計の帯）の高さだけ空ける（PWA でホーム画面から開いたときのため）。
          relative ＝ メニュー（absolute）を、ヘッダーのすぐ下に重ねる基準にするため。
        */}
        {/*
          site-header ＝ 紺から少し深い紺へ変わる帯（packages/ui/src/brand.css。2026-12-05 docs/design/brand.md）。
          中の部品の見た目は packages/ui/src/header-styles.ts で、すべてのサイトとそろえている。
        */}
        <header className="site-header relative pt-[env(safe-area-inset-top)]">
          <div className={`${HEADER_INNER} max-w-5xl max-sm:flex-nowrap max-sm:gap-x-3`}>
            {/*
              ロゴ（シンボル＋「スタディしけん」＋試験の名前。packages/ui/src/Logo.tsx）。トップへのリンク。
              スマホ幅では名前を少し小さく（15px）して、右の「メニュー」ボタンと並んでも、言葉の途中で折れにくくする。
            */}
            <Link href="/" className={HEADER_BRAND_LINK}>
              <Logo
                tone="onDark"
                siteName={SITE_NAME}
                examName={<span className="jp-phrase">{site.appName}</span>}
                // スマホでは短い表示名（3行にならないように。2026-12-06 開発者の決定）
                examNameShort={site.headerShortName}
              />
            </Link>
            {/* mob:hidden ＝ スマホ・タブレットの見た目では隠す（リンクは下のタブバーとメニューの中。2026-12-06） */}
            <nav aria-label="出題モード" className="flex gap-1 text-[15px] font-bold mob:hidden">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className={HEADER_NAV_LINK}>
                  {n.label}
                </Link>
              ))}
            </nav>
            <div className="ml-auto text-[15px] font-bold mob:hidden">
              <HeaderAuth />
            </div>
            {/* スマホ・タブレットの見た目だけの「メニュー」ボタン（PC の見た目では出ない） */}
            <MobileMenu nav={NAV} />
          </div>
        </header>
        {children}
        {/*
          フッター（packages/ui/src/SiteFooter.tsx。すべてのサイトで同じ形）。
          関係のないことの表記は、サイトの設定に差しかえの文があればそれ（SC は IPA について書く。site.ts の disclaimer）。
          規約とポリシーは、すべてのサイトで共通の文書（入口のサイトに置いている）。
        */}
        {/*
          下の浮いたタブバー（スマホ・タブレットの見た目のときだけ。packages/ui/src/BottomTabBar.tsx。2026-12-06）。
          中身は、ヘッダーのリンクのうち、よく使う4つ＋マイページ。「1問ずつ」はメニューの中に残す（タブは5つまでにするため）。
        */}
        <BottomTabBar items={TAB_ITEMS} />
        <SiteFooter
          siteName={SITE_NAME}
          examName={site.appName}
          portalHref={site.portalOrigin}
          examId={site.exam}
          links={[
            // このサイトにだけあるページ（SC の用語集など。サイトの設定の footerLinks。ないサイトでは何も足さない）
            ...(site.footerLinks ?? []),
            { href: termsUrl(site), label: "利用規約", external: true },
            { href: privacyUrl(site), label: "プライバシーポリシー", external: true },
          ]}
          disclaimer={site.disclaimer ?? DISCLAIMER}
        />
      </body>
    </html>
  );
}
