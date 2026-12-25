/*
  ================================================================
  検索エンジン向けの設定（入口のサイト）
  ================================================================
  ページの題名・説明・正規の URL（canonical）・SNS のカード（OGP）と、構造化データ（JSON-LD）の運営者・書き手を作ります。
  書き方は基本情報のアプリ（apps/fe/src/lib/seo.ts）にそろえています。

  ■ ページごとに openGraph・twitter を作る理由
    Next.js の metadata は「浅い合成」で、子のページで openGraph を書くと、レイアウトの openGraph が丸ごと置き換わります。
    ページごとの題名・説明・URL が SNS のカードに出るよう、publicPage がまとめて作ります（apps/fe と同じ考え方）。

  ■ このサイトの SEO の決まり（2026-11-29 の点検で決めた。docs/spec/10-multi-exam.md 9-10-1）
    ・検索に出すページ（公開ページ）は publicPage で作り、題名・説明・正規の URL・SNS のカードを必ず持たせる。
      題名は「ページの名前｜スタディしけん」（全角で約30字以内）。説明は約120字以内で、ページごとに変える。
    ・人ごとのページ（ログイン・マイページ・アカウントの設定）と /offline は privatePage で作り、検索に出さない（noindex）。
      sitemap.xml（src/app/sitemap.ts）には公開ページだけを載せる（E2E の tests/e2e/seo.spec.ts で確かめている）。
    ・トップ以外の公開ページには、パンくず（src/components/Breadcrumbs.tsx）を出し、同じ並びから BreadcrumbList を作る。
*/

import type { Metadata } from "next";

import { AUTHOR_TITLE, SITE_NAME, SITE_ORIGIN, TAGLINE } from "./brand";

/**
 * トップページの題名（ブラウザのタブと検索結果の題名）。layout.tsx の既定の題名と、トップの SNS のカードの題名に使う。
 * 検索されそうな試験の名前を前に置き、サイトの名前を後ろに置く（ほかのページの「○○｜スタディしけん」と同じ順）。
 * 全角で約30字に収めるため、試験の名前は短い呼び名にし、「模擬試験」は「模試」と書く（くわしい名前は説明 TAGLINE に入れた）。
 * 2026-12-26 に、公開中の試験に合わせて診断士と G検定を入れた（30字に収めるため、共通テスト・支援士・Python は説明の TAGLINE に任せる）。
 */
export const HOME_TITLE = `基本情報・診断士・AWS・G検定の無料模試｜${SITE_NAME}`;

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
  // SNS のカードの題名。トップ（title が null）は、ブラウザのタブと同じ HOME_TITLE にする（サイトの名前だけだと、何のサイトか伝わらないため）
  const ogTitle = title ? `${title}｜${SITE_NAME}` : HOME_TITLE;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "ja_JP", url: path, title: ogTitle, description, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title: ogTitle, description, images: [OG_IMAGE] },
  };
}

/**
 * 検索に出さないページ（人ごとのページと /offline）の metadata を作る（2026-11-29 の SEO の点検で足した）。
 * 説明を書かないと、layout.tsx の説明（トップの TAGLINE）がそのまま使われ、ページの中身と合わなくなるので、ページごとに渡す。
 * 正規の URL（canonical）は付けない。検索に出さないページなので、どの URL を正規とするかを伝える必要がないため。
 *
 * @param title ページの題名（後ろにサイトの名前が付く）
 * @param description ページの説明（SNS で共有されたときのカードにも出る）
 * @returns metadata（robots は index: false ＝ 検索結果に出さない、follow: false ＝ ページの中のリンクもたどらなくてよい）
 */
export function privatePage(title: string, description: string): Metadata {
  return { title, description, robots: { index: false, follow: false } };
}

/** 構造化データの「このサイトの運営者（Organization）」。基本情報のアプリの ORGANIZATION と同じ考え方 */
export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE_ORIGIN}/#organization`,
  name: SITE_NAME,
  url: `${SITE_ORIGIN}/`,
  logo: `${SITE_ORIGIN}/icon.png`,
  description: TAGLINE,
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

/** パンくずの1項目。href はサイトの中のパス（"/" から始まる） */
export type BreadcrumbItem = { name: string; href: string };

/**
 * パンくずの構造化データ（BreadcrumbList）を作る（2026-11-29。基本情報のアプリの Breadcrumbs と同じ形）。
 * Google は、検索結果で URL のかわりに、この道のり（例：study-shiken.com › 利用規約）を出すことがあります。
 * 画面のパンくず（src/components/Breadcrumbs.tsx）と同じ並びから作るので、画面と構造化データが食い違いません。
 *
 * @param items トップから今いるページまでの並び（最後が今いるページ）
 * @returns JSON-LD の中身
 */
export function breadcrumbJsonLd(items: readonly BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1, // 1 から数える（schema.org の決まり）
      name: item.name,
      item: `${SITE_ORIGIN}${item.href}`,
    })),
  };
}
