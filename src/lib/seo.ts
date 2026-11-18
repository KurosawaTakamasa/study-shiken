/*
  ================================================================
  検索エンジン向けの設定（SEO）をまとめたもの
  ================================================================
  SEO（Search Engine Optimization）＝ Google などの検索で、このサイトを見つけてもらいやすくする工夫。
  ここでは、どのページにも共通する決まりを関数と定数にしています。

    - publicPage … 検索に出したいページの metadata（題名・説明・正規の URL）を作る
    - NOINDEX    … 検索に出さないページ（解答画面・結果・マイページなど）に付ける設定
    - SITEMAP_PAGES … sitemap.xml（src/app/sitemap.ts）に載せるページの一覧
    - ORGANIZATION … 構造化データ（JSON-LD）に書く「このサイトの運営者」（名前・URL・ロゴ）

  ■ 正規の URL（canonical）とは
    同じ中身のページが、別の URL（例：末尾に ?ref=x が付いたもの）でも開けるとき、
    「このページの本当の URL はこれです」と検索エンジンに伝える印です。評価が分散しないようにします。
    ルートのレイアウトに書くと全ページが同じ URL（/）を名乗ってしまうので、ページごとに書きます。

  ■ 検索に出さないページ（noindex）
    解答の途中や結果、マイページ、ログインなどは、人によって中身が違うか、検索から来ても役に立たないページです。
    robots.txt で「読まないで」とすると、検索エンジンはページの中の noindex を読めなくなり、
    URL だけが検索結果に残ることがあります。そこで robots.txt では止めず、ページに noindex を付けます。
*/

import type { Metadata } from "next";

import { SITE_NAME, SITE_ORIGIN } from "@/lib/brand";

/**
 * 検索に出したいページの metadata を作る。
 *
 * @param path ページの URL のパス（例："/mock"）。正規の URL になる（頭のドメインは layout.tsx の metadataBase が付ける）
 * @param title ページの題名（layout.tsx の title.template で、後ろにサイトの名前が付く）
 * @param description 検索結果の題名の下に出る説明（120文字くらいまでが表示されやすい）
 */
export function publicPage(path: string, title: string, description: string): Metadata {
  return { title, description, alternates: { canonical: path } };
}

/**
 * 検索に出さないページに付ける設定。
 * index: false ＝ 検索結果に載せない。follow: false ＝ このページの中のリンクもたどらなくてよい。
 */
export const NOINDEX: Metadata["robots"] = { index: false, follow: false };

/** sitemap.xml に載せるページ（セットの開始画面と解説記事は、sitemap.ts でそれぞれの一覧から足す） */
export const SITEMAP_PAGES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/mock", priority: 0.9 },
  { path: "/practice", priority: 0.9 },
  { path: "/single", priority: 0.7 },
  { path: "/articles", priority: 0.7 },
  { path: "/playground", priority: 0.7 },
  { path: "/q", priority: 0.7 }, // 今日の1問の一覧（2026-11-16）。配信した問題のページへの入口
  { path: "/legal/terms", priority: 0.2 },
  { path: "/legal/privacy", priority: 0.2 },
];

/**
 * 構造化データ（JSON-LD。src/components/JsonLd.tsx）に書く「このサイトの運営者（Organization）」。
 *
 * ■ 1つにまとめる理由（2026-11-18 の SEO の更新）
 *   以前は、アプリの説明（WebApplication の provider）や記事（Article の author・publisher）に、
 *   名前と URL をそれぞれ書いていました。書く場所ごとに中身がずれると、検索エンジンが別の運営者だと思うおそれがあるので、
 *   ここに1つだけ書いて、どこでもこれを使います。トップページ（src/app/page.tsx）では、これを単独でも出します。
 * ■ @id とは
 *   「この Organization の名札」です。同じ @id のものは同じ運営者だと、検索エンジンに伝わります。
 *   ページの URL の後ろに #organization を付けた形は、よく使われる書き方です（実在のページを指す必要はない）。
 * ■ logo（ロゴ）
 *   Google の検索結果に、サイトのロゴとして出ることがある画像です。
 *   新しく画像は作らず、今あるアイコン（src/app/icon.png。192×192。Next.js が /icon.png として出す）を使います。
 *   Google は 112×112 以上の画像を求めているので、この大きさで足ります。
 */
export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE_ORIGIN}/#organization`,
  name: SITE_NAME,
  url: `${SITE_ORIGIN}/`,
  logo: `${SITE_ORIGIN}/icon.png`,
};
