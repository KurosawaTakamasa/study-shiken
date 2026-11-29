/*
  ================================================================
  検索エンジン向けの構造化データ（共通テスト「情報Ⅰ」。AWS AI のアプリ〈apps/aif/src/lib/seo.ts〉と同じ形）
  ================================================================
  構造化データ（JSON-LD）＝「このページは何か」を、検索エンジンが読みやすい決まった形（schema.org）で書いたもの。
  画面には何も出ません。部品 src/components/JsonLd.tsx で <script type="application/ld+json"> として出します。

  ■ 運営者（Organization）は、スタディしけん全体で1つ
    入口のサイト（study-shiken.com）の運営者と同じ @id（ID の役目をする URL）を使います。
    @id が同じなら、検索エンジンは「すべてのサイトの運営者は同じ」と分かるためです。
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
  用語集の構造化データ（DefinedTermSet・DefinedTerm。2026-11-29 の SEO の対策）
  ================================================================
  DefinedTermSet ＝ 「用語集」、DefinedTerm ＝ 「用語集の中の1つの用語（名前と意味）」を表す schema.org の型です。
  用語の一覧のページ（/words）に用語集を、用語のページ（/words/<slug>）に用語を出します。
  用語集の @id を1つに決めておき、用語の inDefinedTermSet からその @id を指すと、
  検索エンジンは「この用語は、この用語集の中の1つ」と分かります。
  中身は画面に出す文と同じもの（用語・読み・意味）だけにします（画面にない説明を構造化データにだけ書かないため）。
*/

/** 用語集の @id（/words のページの URL に #termset を付けたもの） */
export const TERM_SET_ID = `${SITE_ORIGIN}/words#termset`;

/** 用語集の名前（画面の見出しと同じ） */
export const TERM_SET_NAME = "共通テスト「情報Ⅰ」の用語集";

/** 構造化データに入れる用語の項目（packages/joho1-core の Word のうち、画面に出すもの） */
type TermLike = { slug: string; term: string; reading: string; en?: string; meaning: string };

/**
 * 用語1つの DefinedTerm を作る。
 *
 * @param w 用語
 * @param withContext true なら、ページに単独で出すための "@context" を付ける
 * @returns DefinedTerm の構造化データ
 */
export function definedTermJsonLd(w: TermLike, withContext = true) {
  return {
    ...(withContext ? { "@context": "https://schema.org" } : {}),
    "@type": "DefinedTerm",
    "@id": `${SITE_ORIGIN}/words/${w.slug}#term`,
    name: w.term,
    // alternateName ＝ 別の呼び方。読み（ひらがな）と英語の名前を入れる（「かようせい」「Availability」で探す人のため）
    alternateName: [w.reading, ...(w.en ? [w.en] : [])],
    description: w.meaning,
    url: `${SITE_ORIGIN}/words/${w.slug}`,
    inDefinedTermSet: TERM_SET_ID,
  };
}

/**
 * 用語集（DefinedTermSet）を作る。中に、すべての用語の DefinedTerm を入れる。
 *
 * @param words 用語の並び
 * @returns DefinedTermSet の構造化データ
 */
export function definedTermSetJsonLd(words: readonly TermLike[]) {
  return {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    "@id": TERM_SET_ID,
    name: TERM_SET_NAME,
    url: `${SITE_ORIGIN}/words`,
    inLanguage: "ja",
    publisher: ORGANIZATION,
    hasDefinedTerm: words.map((w) => definedTermJsonLd(w, false)),
  };
}

/**
 * ふつうのページの metadata（題名・説明・正規の URL・SNS のカード）を作る。
 * Next.js の metadata は「浅い合成」で、ページで openGraph を書くとレイアウトの openGraph が丸ごと置き換わるので、
 * サイト名・言語もここに書きます（解説記事の articleMetadata と同じ考え方）。
 * 画像は、そのページの場所に opengraph-image のファイルがあればそれが使われ（Next.js の決まり。ファイルのほうが優先）、
 * なければ withImage でサイト共通の画像を指定します。
 *
 * @param p.title 題名（layout.tsx の title.template で、後ろにアプリ名とサイト名が付く）
 * @param p.description 説明（検索結果の題名の下に出る。120字くらいまで）
 * @param p.path ページのパス（"/words" など。正規の URL になる）
 * @param p.withImage true ならサイト共通の SNS の画像を指定する（ページ専用の画像のファイルがないとき）
 * @returns Next.js の metadata
 */
export function pageMetadata(p: { title: string; description: string; path: string; withImage?: boolean }) {
  const og = p.withImage ? { images: [{ url: "/opengraph-image", width: 1200, height: 630 }] } : {};
  const tw = p.withImage ? { images: [{ url: "/twitter-image", width: 1200, height: 630 }] } : {};
  return {
    title: p.title,
    description: p.description,
    alternates: { canonical: p.path },
    openGraph: { type: "website" as const, siteName: SITE_NAME, locale: "ja_JP", url: p.path, title: p.title, description: p.description, ...og },
    twitter: { card: "summary_large_image" as const, title: p.title, description: p.description, ...tw },
  };
}
