/*
  ================================================================
  検索エンジン向けの設定（入口のサイト）
  ================================================================
  ページの題名・説明・正規の URL（canonical）・SNS のカード（OGP）と、構造化データ（JSON-LD）の運営者・書き手を作ります。
  書き方は基本情報のアプリ（apps/fe/src/lib/seo.ts）にそろえています。

  ■ ページごとに openGraph・twitter を作る理由
    Next.js の metadata は「浅い合成」で、子のページで openGraph を書くと、レイアウトの openGraph が丸ごと置き換わります。
    ページごとの題名・説明・URL が SNS のカードに出るよう、publicPage がまとめて作ります（apps/fe と同じ考え方）。
*/

import type { Metadata } from "next";

import { AUTHOR_TITLE, SITE_NAME, SITE_ORIGIN } from "./brand";

/** SNS のカードの画像（2026-11-29 から入口専用の画像。src/app/opengraph-image.tsx が作る） */
export const OG_IMAGE = { url: `${SITE_ORIGIN}/opengraph-image`, width: 1200, height: 630, alt: SITE_NAME };

/**
 * 検索に出したいページの metadata を作る。
 *
 * @param path ページの URL のパス（例："/about"）。正規の URL になる（頭のドメインは layout.tsx の metadataBase が付ける）
 * @param title ページの題名（layout.tsx の title.template で、後ろにサイトの名前が付く。トップは null で既定の題名）
 * @param description 検索結果の題名の下に出る説明
 */
export function publicPage(path: string, title: string | null, description: string): Metadata {
  const ogTitle = title ? `${title}｜${SITE_NAME}` : SITE_NAME;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "ja_JP", url: path, title: ogTitle, description, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title: ogTitle, description, images: [OG_IMAGE] },
  };
}

/** 構造化データの「このサイトの運営者（Organization）」。基本情報のアプリの ORGANIZATION と同じ考え方 */
export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE_ORIGIN}/#organization`,
  name: SITE_NAME,
  url: `${SITE_ORIGIN}/`,
  logo: `${SITE_ORIGIN}/icon.png`,
};

/** 構造化データの「運営者（Person）」。名前は出さず、肩書きだけ（2026-11-23 開発者の決定） */
export const AUTHOR = {
  "@type": "Person",
  "@id": `${SITE_ORIGIN}/about#author`,
  name: `${SITE_NAME} 運営者`,
  jobTitle: AUTHOR_TITLE,
  url: `${SITE_ORIGIN}/about`,
};

/**
 * よくある質問の構造化データ（FAQPage）を作る（2026-11-29。トップページの「よくある質問」と同じ配列から）。
 *
 * @param items 質問と答えの並び（src/lib/home-content.ts の FAQ）
 * @returns JSON-LD の中身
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
