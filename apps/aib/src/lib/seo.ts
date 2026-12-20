/*
  ================================================================
  検索エンジン向けの構造化データと、記事のページの metadata（AWS 認定 AI Business Strategist。CLF のアプリの写し）
  ================================================================
  構造化データ（JSON-LD）＝「このページは何か」を、検索エンジンが読みやすい決まった形（schema.org という共通の語彙）で書いたもの。
  画面には何も出ません。部品 src/components/JsonLd.tsx で <script type="application/ld+json"> として出します。
  AWS AI のアプリ（apps/aif/src/lib/seo.ts）と同じ中身を、このサイトの設定（src/lib/site.ts の SITE）から作ります。

  ■ 2026-12-03 に出し始めた理由
    公開の前は、検索に載せない（noindex）ので構造化データは役に立たず、出していませんでした
    （packages/cert-ui/src/lib/seo.ts の説明）。サイトを公開した（site.ts の indexable が true）ので、
    AWS-9 の作業で、このアプリの中にだけ足しました（共通の部品 packages/cert-ui は CLF・SAA のサイトと共有なので変えない）。

  ■ 運営者（Organization）は、スタディしけん全体で1つ
    入口のサイト（study-shiken.com）の運営者と同じ @id（ID の役目をする URL）を使います。
    @id が同じなら、検索エンジンは「どのサイトの運営者も同じ」と分かるためです。

  ■ 題名の幅・ページの metadata
    検索結果の題名の幅の数え方（titleWidth）と、ふつうのページの metadata（pageMetadata）は、共通の部品
    （@study-shiken/cert-ui/seo）のものを使います。記事のページだけは、SNS のカードに「記事」であることと
    公開日・更新日を入れたいので、ここの articlePageMetadata で上書きします。
*/

import type { Metadata } from "next";

import { pageMetadata } from "@study-shiken/cert-ui/seo";
import { AUTHOR_TITLE, SITE_NAME } from "@study-shiken/cert-ui/site";

import { SITE } from "./site";

// 記事のテストなどから、このファイル1つで読めるように、共通の部品の題名の関数を読み込み直す（再エクスポート）
export { SEARCH_TITLE_MAX_WIDTH, searchTitle, titleWidth } from "@study-shiken/cert-ui/seo";

/** スタディしけん全体の運営者（入口のサイトの ORGANIZATION と同じ @id） */
export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE.portalOrigin}/#organization`,
  name: SITE_NAME,
  url: `${SITE.portalOrigin}/`,
  logo: `${SITE.portalOrigin}/icon.png`,
};

/**
 * 記事の書き手（Person）。名前は出さず、肩書きだけ（2026-11-23 開発者の決定。入口のサイトの AUTHOR と同じ @id）。
 */
export const AUTHOR = {
  "@type": "Person",
  "@id": `${SITE.portalOrigin}/about#author`,
  name: `${SITE_NAME} 運営者`,
  jobTitle: AUTHOR_TITLE,
  url: `${SITE.portalOrigin}/about`,
};

/** このサイト（WebSite）。トップページに出す */
export const WEBSITE = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE.siteOrigin}/#website`,
  name: `${SITE.appName}｜${SITE_NAME}`,
  url: SITE.siteOrigin, // 最後に / を付けない（住所の頭の下では /<住所>/ が /<住所> へ転送されるため）
  inLanguage: "ja",
  publisher: ORGANIZATION,
};

/** 運営者（Organization）を、それだけで1つの構造化データとして出す形（トップページに出す。@context を付けたもの） */
export const ORGANIZATION_JSON_LD = { "@context": "https://schema.org", ...ORGANIZATION };

/**
 * よくある質問（FAQPage）の構造化データを作る。画面に出す質問と同じ配列から作ること
 * （画面にない質問を構造化データにだけ書くのは、Google の決まりで禁止されているため）。
 *
 * @param items 質問と答え（答えは文字だけ。src/lib/faq.ts の FAQ）
 * @returns FAQPage の構造化データ
 */
export function faqJsonLd(items: readonly { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({
      "@type": "Question",
      name: it.q,
      acceptedAnswer: { "@type": "Answer", text: it.a },
    })),
  };
}

/** articlePageMetadata に渡す値 */
type ArticleMetaInput = {
  /** 検索結果の題名（後ろの「｜スタディしけん」は付けずに渡す） */
  title: string;
  /** SNS のカードの題名（記事の長い題名。SNS のカードは2行まで出せるため） */
  socialTitle: string;
  /** 検索結果の説明（120字まで） */
  description: string;
  /** サイトの中のパス（"/articles/aib-overview" など） */
  path: string;
  /** 公開日と更新日（"2026-12-03" の形） */
  published: string;
  modified: string;
};

/**
 * 記事のページの metadata（題名・説明・正規の URL・SNS のカード）を作る。
 *
 * 共通の pageMetadata は、og:type が website で、SNS のカードの題名も検索結果の題名と同じです。
 * 記事では、og:type を article にして公開日・更新日を入れ、SNS のカードには内容がよく分かる長い題名を出したいので、
 * pageMetadata の結果の openGraph と twitter だけを上書きします（AWS AI の pageMetadata の type: "article" と同じ結果）。
 * Next.js の metadata は「浅い合成」なので、openGraph は画像やサイト名も含めて丸ごと書き直します。
 *
 * @param input 題名・説明・パス・日付
 * @returns Next.js の metadata
 */
export function articlePageMetadata(input: ArticleMetaInput): Metadata {
  const base = pageMetadata(SITE, { title: input.title, description: input.description, path: input.path });
  return {
    ...base,
    openGraph: {
      ...base.openGraph,
      type: "article",
      title: input.socialTitle,
      publishedTime: input.published,
      modifiedTime: input.modified,
    },
    twitter: { ...base.twitter, title: input.socialTitle },
  };
}

/**
 * 記事の一覧など、ふつうのページの metadata（共通の pageMetadata に、このサイトの設定を入れて呼ぶだけ）。
 *
 * @param input 題名・説明・パス
 * @returns Next.js の metadata
 */
export function sitePageMetadata(input: { title: string; description: string; path: string }): Metadata {
  return pageMetadata(SITE, input);
}

