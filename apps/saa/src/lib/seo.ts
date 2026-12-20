/*
  ================================================================
  検索エンジン向けの構造化データと、記事のページの metadata（AWS 認定 ソリューションアーキテクト アソシエイト。2026-12-03 の AWS-9）
  ================================================================
  構造化データ（JSON-LD）＝「このページは何か」を、検索エンジンが読みやすい決まった形（schema.org という共通の語彙）で書いたもの。
  画面には何も出ません。部品 src/components/JsonLd.tsx で <script type="application/ld+json"> として出します。
  AWS AI のアプリ（apps/aif/src/lib/seo.ts）と同じ中身で、サイトの名前と URL を、このサイトの設定（src/lib/site.ts の SITE）から入れます。

  ■ 公開したので出す
    CLF・SAA の共有の部品（packages/cert-ui）は、公開の前は構造化データを出さない決まりでした。
    2026-12-03 に SAA を公開した（site.ts の indexable が true）ので、このサイトの中だけで出します
    （共有の部品は、同じ作業を CLF でしている別の担当とぶつからないよう、変えていません）。

  ■ 運営者（Organization）は、スタディしけん全体で1つ
    入口のサイト（study-shiken.com）の運営者と同じ @id（ID の役目をする URL）を使います。
    @id が同じなら、検索エンジンは「どのサイトの運営者も同じ」と分かるためです。
*/

import type { Metadata } from "next";

import { pageMetadata } from "@study-shiken/cert-ui/seo";
import { AUTHOR_TITLE, SITE_NAME } from "@study-shiken/cert-ui/site";

import { SITE } from "./site";

/** スタディしけん全体の運営者（入口のサイト・AWS AI の ORGANIZATION と同じ @id） */
export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE.portalOrigin}/#organization`,
  name: SITE_NAME,
  url: `${SITE.portalOrigin}/`,
  logo: `${SITE.portalOrigin}/icon.png`,
};

/**
 * 記事の書き手（Person）。名前は出さず、肩書きだけ（2026-11-23 開発者の決定。入口のサイト・AWS AI の AUTHOR と同じ @id）。
 */
export const AUTHOR = {
  "@type": "Person",
  "@id": `${SITE.portalOrigin}/about#author`,
  name: `${SITE_NAME} 運営者`,
  jobTitle: AUTHOR_TITLE,
  url: `${SITE.portalOrigin}/about`,
};

/** このサイト（WebSite）。トップページに出す。発行者（publisher）は運営者 */
export const WEBSITE = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE.siteOrigin}/#website`,
  name: `${SITE.appName}｜${SITE_NAME}`,
  url: SITE.siteOrigin, // 最後に / を付けない（住所の頭の下では /<住所>/ が /<住所> へ転送されるため）
  inLanguage: "ja",
  publisher: ORGANIZATION,
};

/** 運営者をトップページに単独でも出すための形（ORGANIZATION に @context〈どの語彙か〉を付けたもの） */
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
  /** 検索結果の題名（後ろの「｜スタディしけん」は付けずに渡す。短い seoTitle） */
  title: string;
  /** SNS のカードの題名（内容がよく分かる、長い元の題名） */
  socialTitle: string;
  /** 検索結果の説明（120字まで） */
  description: string;
  /** サイトの中のパス（"/articles/saa-overview" など） */
  path: string;
  /** 公開日と更新日（"2026-12-03" の形） */
  published: string;
  modified: string;
};

/**
 * 記事のページの metadata（題名・説明・正規の URL・SNS のカード）を作る。
 *
 * ふつうのページは共有の部品の pageMetadata（packages/cert-ui/src/lib/seo.ts）を使います。
 * 記事だけは、SNS のカードを「記事」（og:type が article、公開日・更新日つき）にし、カードの題名を長い元の題名にしたいので、
 * pageMetadata の結果の openGraph と twitter を、ここで記事用に作り直します（AWS AI の pageMetadata の type: "article" と同じ結果）。
 * Next.js の metadata は「浅い合成」で、openGraph を書くと丸ごと置き換わるため、サイト名・言語・画像も含めて書き直します。
 *
 * @param input 題名・説明・パス・日付
 * @returns Next.js の metadata
 */
export function articlePageMetadata(input: ArticleMetaInput): Metadata {
  const base = pageMetadata(SITE, { title: input.title, description: input.description, path: input.path });
  return {
    ...base,
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      locale: "ja_JP",
      url: input.path,
      title: input.socialTitle,
      description: input.description,
      publishedTime: input.published,
      modifiedTime: input.modified,
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: SITE.ogImageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: input.socialTitle,
      description: input.description,
      images: [{ url: "/twitter-image", width: 1200, height: 630, alt: SITE.ogImageAlt }],
    },
  };
}
