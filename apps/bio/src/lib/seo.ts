/*
  ================================================================
  検索エンジン向けの構造化データ（高校生物 演習。apps/aif の src/lib/seo.ts と同じ形）
  ================================================================
  構造化データ（JSON-LD）＝「このページは何か」を、検索エンジンが読みやすい決まった形（schema.org）で書いたもの。
  画面には何も出ません。部品 src/components/JsonLd.tsx で <script type="application/ld+json"> として出します。
  公開の前（src/lib/brand.ts の INDEXABLE が false）は、ページ自体を検索に載せないので、出していても検索には使われません。

  ■ 運営者（Organization）は、スタディしけん全体で1つ
    入口のサイト（study-shiken.com）の運営者と同じ @id を使います。@id が同じなら、検索エンジンは「運営者は同じ」と分かるためです。
*/

import { APP_NAME, AUTHOR_TITLE, PORTAL_ORIGIN, SITE_NAME, SITE_ORIGIN } from "./brand";

/** スタディしけん全体の運営者（入口のサイトの ORGANIZATION と同じ @id） */
export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${PORTAL_ORIGIN}/#organization`,
  name: SITE_NAME,
  url: `${PORTAL_ORIGIN}/`,
  logo: `${PORTAL_ORIGIN}/icon.png`,
};

/** 記事の書き手（Person）。名前は出さず、肩書きだけ（入口のサイトの AUTHOR と同じ @id） */
export const AUTHOR = {
  "@type": "Person",
  "@id": `${PORTAL_ORIGIN}/about#author`,
  name: `${SITE_NAME} 運営者`,
  jobTitle: AUTHOR_TITLE,
  url: `${PORTAL_ORIGIN}/about`,
};

/** このサイト（WebSite）。トップページに出す */
export const WEBSITE = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_ORIGIN}/#website`,
  name: `${APP_NAME}｜${SITE_NAME}`,
  url: `${SITE_ORIGIN}/`,
  inLanguage: "ja",
  publisher: ORGANIZATION,
};

/**
 * よくある質問（FAQPage）の構造化データを作る。画面に出す質問と同じ配列から作ること。
 *
 * @param items 質問と答え（答えは文字だけ）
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
