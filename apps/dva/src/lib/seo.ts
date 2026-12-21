/*
  ================================================================
  検索エンジン向けの構造化データ（AWS DVA。Python 3 実践試験のアプリ apps/pyj/src/lib/seo.ts のうち、トップで使う分の写し。2026-12-21）
  ================================================================
  構造化データ（JSON-LD）＝「このページは何か」を、検索エンジンが読みやすい決まった形（schema.org という共通の語彙）で書いたもの。
  画面には何も出ません。部品 src/components/JsonLd.tsx で <script type="application/ld+json"> として出します。

  ■ 本番に出したので、トップで出し始めた（2026-12-21）
    公開の前は、検索に載せないので出していませんでした（src/lib/faq.ts の説明）。
    本番に出して検索に載せる設定（site.ts の indexable）を true にしたので、ほかの試験のサイトと同じ
    WebSite（このサイト）・Organization（運営者）・FAQPage（よくある質問）をトップに出します。
    記事はまだないので、記事用の形（Article・書き手）は、記事を足すときに apps/pyj/src/lib/seo.ts から写します。

  ■ 運営者（Organization）は、スタディしけん全体で1つ
    入口のサイト（study-shiken.com）の運営者と同じ @id（ID の役目をする URL）を使います。
    @id が同じなら、検索エンジンは「どのサイトの運営者も同じ」と分かるためです。
*/

import { SITE_NAME } from "@study-shiken/cert-ui/site";

import { SITE } from "./site";

/** スタディしけん全体の運営者（入口のサイトの ORGANIZATION と同じ @id） */
export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE.portalOrigin}/#organization`,
  name: SITE_NAME,
  url: `${SITE.portalOrigin}/`,
  logo: `${SITE.portalOrigin}/icon.png`,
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
