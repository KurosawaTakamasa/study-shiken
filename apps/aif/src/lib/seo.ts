/*
  ================================================================
  検索エンジン向けの構造化データ（AWS AI プラクティショナー。2026-11-29 の SEO の対策）
  ================================================================
  構造化データ（JSON-LD）＝「このページは何か」を、検索エンジンが読みやすい決まった形（schema.org）で書いたもの。
  画面には何も出ません。部品 src/components/JsonLd.tsx で <script type="application/ld+json"> として出します。

  ■ 運営者（Organization）は、スタディしけん全体で1つ
    入口のサイト（study-shiken.com）の運営者と同じ @id（ID の役目をする URL）を使います。
    @id が同じなら、検索エンジンは「3つのサイトの運営者は同じ」と分かるためです。

  ■ ページごとの題名・説明・SNS のカード（pageMetadata。2026-11-29「全てのページに対してSEO対策を万全に」で足した）
    検索に載せるページは、すべて pageMetadata で metadata を作ります。くわしくは pageMetadata の説明。
*/

import type { Metadata } from "next";

import { APP_NAME, AUTHOR_TITLE, OG_IMAGE_ALT, PORTAL_ORIGIN, SITE_NAME, SITE_ORIGIN } from "./brand";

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
  url: SITE_ORIGIN, // 最後に / を付けない（/aif/ は /aif へ転送されるため）
  inLanguage: "ja",
  publisher: ORGANIZATION,
};

/**
 * よくある質問（FAQPage）の構造化データを作る。画面に出す質問と同じ配列から作ること
 * （画面にない質問を構造化データにだけ書くのは、Google の決まりで禁止されているため）。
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

/*
  ================================================================
  検索結果に出る題名の長さ
  ================================================================
  Google の検索結果の題名は、だいたい全角30字ぶりの幅をこえると、後ろが「…」で切れます。
  半角の英数字（AWS・AIF-C01 など）は全角のおよそ半分の幅なので、「全角は1、半角は0.5」と数えた幅で確かめます。
  切れても検索の順位が下がるわけではありませんが、大事な言葉（試験の名前など）が見えなくなるので、
  大事な言葉を前のほうに置き、全体をこの幅に収めます（seo.test.ts と E2E の seo.spec.ts で確かめる）。
*/

/** 検索結果の題名の幅の上限（全角1・半角0.5で数えた幅。「全角で約30字」の目安に、少しゆとりを持たせた値） */
export const SEARCH_TITLE_MAX_WIDTH = 33;

/**
 * 文字の幅を数える（全角1・半角0.5）。
 *
 * @param text 数える文字
 * @returns 幅（例：「AIF-C01 の合格点」は 3.5 + 0.5 + 4 = 8）
 */
export function titleWidth(text: string): number {
  let width = 0;
  // for...of で1文字ずつ取り出す（絵文字などの2つ分の文字も1文字として数えるため）
  for (const ch of text) width += /[\x20-\x7e]/.test(ch) ? 0.5 : 1;
  return width;
}

/**
 * 検索結果に出す題名を作る（「ページの題名｜スタディしけん」）。
 *
 * layout.tsx の title.template（「%s｜AWS AI プラクティショナー模試｜スタディしけん」）は、後ろだけで全角23字ぶりあり、
 * ページの題名の入る場所がほとんど残りません。そこで、検索に載せるページは、試験の名前（AWS AI プラクティショナー・AIF-C01）を
 * ページの題名の前のほうに入れたうえで、後ろはサイトの名前だけにします（入口のサイトの template「%s｜スタディしけん」と同じ形）。
 * ログインなど検索に載せないページは、ブラウザのタブで分かりやすいよう、今までどおり template を使います。
 *
 * @param title ページの題名（試験の名前を含めた、検索されそうな言葉が前に来る文）
 * @returns 「title｜スタディしけん」
 */
export function searchTitle(title: string): string {
  return `${title}｜${SITE_NAME}`;
}

/** pageMetadata に渡す値 */
type PageMetaInput = {
  /** ページの題名（searchTitle の説明。後ろの「｜スタディしけん」は付けずに渡す） */
  title: string;
  /** 検索結果の説明（約120字まで。ページの中身の要約） */
  description: string;
  /** サイトの中のパス（"/mock" など。正規の URL と og:url になる） */
  path: string;
  /** SNS のカードの題名（省略すると、検索結果の題名と同じ。記事は長い元の題名を出す） */
  socialTitle?: string;
  /** og:type（ふつうのページは website、記事は article） */
  type?: "website" | "article";
  /** 記事の公開日と更新日（type が article のとき。"2026-11-29" の形） */
  published?: string;
  modified?: string;
};

/**
 * 検索に載せるページの metadata（題名・説明・正規の URL・SNS のカード）を作る。
 *
 * ■ なぜページごとに openGraph・twitter まで書くのか
 *   Next.js の metadata は「浅い合成」です。ページで openGraph を書かないと、レイアウトの openGraph
 *   （サイト名と言語だけ）がそのまま使われ、og:url（シェアされたページの URL）が出ません。
 *   また、ページで openGraph を書くと、レイアウトの openGraph は丸ごと置き換わります。
 *   そのため、サイト名・言語・画像も含めて、ここで1ページ分をまとめて作ります。
 *   画像はサイト共通の src/app/opengraph-image.tsx・twitter-image.tsx が作るもの（どのページも同じ画像）。
 *
 * ■ 正規の URL（canonical）
 *   「このページの本当の URL はこれです」と検索エンジンに伝える印。?utm_source=… のようなクエリが付いた URL で
 *   開かれても、クエリのない URL を指すので、同じページが別々に数えられずに済みます。
 *   頭のドメインは layout.tsx の metadataBase（本番の https://study-shiken.com/aif）。
 *
 * @param input 題名・説明・パスなど（PageMetaInput の説明）
 * @returns Next.js の metadata
 */
export function pageMetadata(input: PageMetaInput): Metadata {
  const fullTitle = searchTitle(input.title);
  const social = input.socialTitle ?? fullTitle;
  const isArticle = input.type === "article";
  return {
    // absolute ＝ layout.tsx の title.template を使わず、この題名をそのまま <title> にする
    title: { absolute: fullTitle },
    description: input.description,
    alternates: { canonical: pageUrl(input.path) },
    openGraph: {
      type: isArticle ? "article" : "website",
      siteName: SITE_NAME,
      locale: "ja_JP",
      url: pageUrl(input.path),
      title: social,
      description: input.description,
      ...(isArticle ? { publishedTime: input.published, modifiedTime: input.modified } : {}),
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: OG_IMAGE_ALT }],
    },
    twitter: {
      card: "summary_large_image",
      title: social,
      description: input.description,
      images: [{ url: "/twitter-image", width: 1200, height: 630, alt: OG_IMAGE_ALT }],
    },
  };
}

/**
 * ページの正規の URL（canonical・og:url）。
 * トップ（"/"）だけは、サイトの住所をそのまま使う。"/" のままだと metadataBase とつないで「…/aif/」（最後に / あり）になり、
 * Next.js がその住所を「/aif」へ転送するので、正規の URL が転送先を指す形になってしまう（2026-12-21。docs/spec/23-path-migration.md）。
 *
 * @param path ページの道（例 "/mock"）
 * @returns metadata に渡す URL（トップはサイトの住所、ほかは道のまま）
 */
function pageUrl(path: string): string {
  return path === "/" ? SITE_ORIGIN : path;
}
