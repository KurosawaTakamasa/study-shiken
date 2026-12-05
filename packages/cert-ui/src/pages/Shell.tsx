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

import { JpPhrase } from "@study-shiken/ui/JpPhrase";
import { PullToRefresh } from "@study-shiken/ui/PullToRefresh";
import { PWA_THEME_COLOR } from "@study-shiken/ui/pwa";
import { ServiceWorkerRegister } from "@study-shiken/ui/ServiceWorkerRegister";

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

/**
 * 画面の外枠（<html> と <body>、ヘッダー・フッター）。
 *
 * @param props.site サイトの設定
 * @param props.children 中に入る画面
 */
export function CertShell({ site, children }: { site: CertSite; children: ReactNode }) {
  return (
    <html lang="ja" className="h-full">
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
        <header className="relative bg-navy pt-[env(safe-area-inset-top)] text-white">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2 max-sm:flex-nowrap max-sm:gap-x-3">
            <Link href="/" className="flex min-w-0 flex-col py-1 leading-tight focus-visible:outline-3 focus-visible:outline-white">
              <span className="text-xs">{SITE_NAME}</span>
              {/* スマホ幅では少し小さく（15px）して、右の「メニュー」ボタンと並んでも、名前が言葉の途中で折れにくくする */}
              <span className="jp-phrase font-bold max-sm:text-[15px]">{site.appName}</span>
            </Link>
            <nav aria-label="出題モード" className="flex gap-4 text-[15px] font-bold max-sm:hidden">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="inline-flex min-h-11 items-center hover:underline focus-visible:outline-3 focus-visible:outline-white">
                  {n.label}
                </Link>
              ))}
            </nav>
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
            {/* 入口のサイトへ（試験を選ぶページ）。ほかの試験の対策サイトも見られるように、いちばん上に目立たせて置く */}
            <p className="mb-3">
              <a
                href={site.portalOrigin}
                className="inline-flex min-h-11 items-center text-sm font-bold text-navy underline underline-offset-4 hover:no-underline"
                data-testid="portal-link"
              >
                {SITE_NAME}のトップ（ほかの試験を選ぶ）
              </a>
            </p>
            {/* 関係のないことの表記（サイトの設定に差しかえの文があればそれ。SC は IPA について書く。site.ts の disclaimer） */}
            <p>{site.disclaimer ?? DISCLAIMER}</p>
            {/* 規約とポリシーは、すべてのサイトで共通の文書（入口のサイトに置いている） */}
            <p className="mt-2 flex flex-wrap gap-x-4">
              <a href={termsUrl(site)} className="underline underline-offset-4 hover:no-underline">
                利用規約
              </a>
              <a href={privacyUrl(site)} className="underline underline-offset-4 hover:no-underline">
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
