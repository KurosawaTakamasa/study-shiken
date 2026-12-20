/*
  ================================================================
  ページごとの題名・説明・正規の URL・SNS のカード（AWS 認定 CLF・SAA で共通）
  ================================================================
  AWS AI のアプリ（apps/aif/src/lib/seo.ts。2026-11-29 の SEO の対策）の pageMetadata・searchTitle・titleWidth の写しです（AWS-8）。
  違いは、サイトの名前と画像の代わりの文を、引数のサイトの設定（site.ts の CertSite）から入れることです。

  ■ 公開の前は、検索に載せない
    サイトの設定の indexable が false の間は、各アプリの layout.tsx が、すべてのページに noindex を付けます
    （高校生物のアプリ apps/bio と同じ形）。ここで作る題名・説明・正規の URL は、公開したときにそのまま使える形にしておきます。
  ■ 構造化データ（JSON-LD）は、まだ出さない
    AWS AI は運営者・サイト・よくある質問の構造化データも出していますが、<script> に JSON をそのまま書くには
    dangerouslySetInnerHTML が要ります。公開の前で検索に載せないので、使わない決まりを優先し、公開の準備（AWS-9）で決め直します。
*/

import type { Metadata } from "next";

import { BASE_PATH } from "@study-shiken/ui/base-path";

import { SITE_NAME, type CertSite } from "../site";

/*
  ■ 検索結果に出る題名の長さ
  Google の検索結果の題名は、だいたい全角30字ぶりの幅をこえると、後ろが「…」で切れます。
  半角の英数字（AWS・CLF-C02 など）は全角のおよそ半分の幅なので、「全角は1、半角は0.5」と数えた幅で確かめます。
*/

/** 検索結果の題名の幅の上限（全角1・半角0.5で数えた幅。「全角で約30字」の目安に、少しゆとりを持たせた値） */
export const SEARCH_TITLE_MAX_WIDTH = 33;

/**
 * 文字の幅を数える（全角1・半角0.5）。
 *
 * @param text 数える文字
 * @returns 幅（例：「CLF-C02 の合格点」は 3.5 + 0.5 + 4 = 8）
 */
export function titleWidth(text: string): number {
  let width = 0;
  // for...of で1文字ずつ取り出す（絵文字などの2つ分の文字も1文字として数えるため）
  for (const ch of text) width += /[\x20-\x7e]/.test(ch) ? 0.5 : 1;
  return width;
}

/**
 * 検索結果に出す題名を作る（「ページの題名｜スタディしけん」）。
 * 試験の名前をページの題名の前のほうに入れたうえで、後ろはサイトの名前だけにします（AWS AI と同じ考え方）。
 *
 * @param title ページの題名
 * @returns 「title｜スタディしけん」
 */
export function searchTitle(title: string): string {
  return `${title}｜${SITE_NAME}`;
}

/** pageMetadata に渡す値 */
export type PageMetaInput = {
  /** ページの題名（後ろの「｜スタディしけん」は付けずに渡す） */
  title: string;
  /** 検索結果の説明（約120字まで。ページの中身の要約） */
  description: string;
  /** サイトの中のパス（"/mock" など。正規の URL と og:url になる） */
  path: string;
};

/**
 * 検索に載せるページの metadata（題名・説明・正規の URL・SNS のカード）を作る。
 *
 * Next.js の metadata は「浅い合成」で、ページで openGraph を書くと、レイアウトの openGraph は丸ごと置き換わります。
 * そのため、サイト名・言語・画像も含めて、ここで1ページ分をまとめて作ります（AWS AI の pageMetadata の説明）。
 * 正規の URL（canonical）＝「このページの本当の URL はこれです」と検索エンジンに伝える印。頭のドメインは layout.tsx の metadataBase。
 *
 * @param site サイトの設定（画像の代わりの文）
 * @param input 題名・説明・パス
 * @returns Next.js の metadata
 */
export function pageMetadata(site: Pick<CertSite, "ogImageAlt" | "siteOrigin">, input: PageMetaInput): Metadata {
  const fullTitle = searchTitle(input.title);
  /*
    住所の頭（basePath。例 /clf）の下にあるサイトのトップは、"/" のままだと metadataBase とつないで
    「https://study-shiken.com/clf/」（最後に / あり）になる。Next.js はこの住所を「/clf」へ転送するので、
    正規の URL が転送先を指す形になり、検索エンジンが迷う。そこでトップだけは、サイトの住所をそのまま使う
    （2026-12-20。docs/spec/23-path-migration.md）
  */
  const url = input.path === "/" && BASE_PATH ? site.siteOrigin : input.path;
  return {
    // absolute ＝ layout.tsx の title.template を使わず、この題名をそのまま <title> にする
    title: { absolute: fullTitle },
    description: input.description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "ja_JP",
      url,
      title: fullTitle,
      description: input.description,
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: site.ogImageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: input.description,
      images: [{ url: "/twitter-image", width: 1200, height: 630, alt: site.ogImageAlt }],
    },
  };
}
