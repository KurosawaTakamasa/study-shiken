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
  url: SITE_ORIGIN, // 最後に / を付けない（/joho1/ は /joho1 へ転送されるため）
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

/*
  ================================================================
  検索結果に出る題名の長さ（2026-11-29 の SEO の点検。AWS AI のアプリ〈apps/aif/src/lib/seo.ts〉と同じ決まり）
  ================================================================
  Google の検索結果の題名は、だいたい全角30字ぶりの幅をこえると、後ろが「…」で切れます。
  半角の英数字（IP・DNS など）は全角のおよそ半分の幅なので、「全角は1、半角は0.5」と数えた幅で確かめます。
  切れても検索の順位が下がるわけではありませんが、大事な言葉（「情報Ⅰ」・用語の名前など）が見えなくなるので、
  大事な言葉を前のほうに置き、全体をこの幅に収めます（seo.test.ts と E2E の seo.spec.ts で確かめる）。

  layout.tsx の title.template（「%s｜共通テスト 情報Ⅰ 模試｜スタディしけん」）は、後ろだけで全角21字ぶりあり、
  ページの題名の入る場所がほとんど残りません。そこで、検索に載せるページは、試験の名前（情報Ⅰ）を題名の前のほうに入れたうえで、
  後ろはサイトの名前だけにします（入口のサイトの template「%s｜スタディしけん」・AWS AI のアプリと同じ形）。
  記録・オフラインなど検索に載せないページは、ブラウザのタブで分かりやすいよう、今までどおり template を使います。
*/

/** 検索結果の題名の幅の上限（全角1・半角0.5で数えた幅。「全角で約30字」の目安に、少しゆとりを持たせた値。AWS AI のアプリと同じ） */
export const SEARCH_TITLE_MAX_WIDTH = 33;

/**
 * 文字の幅を数える（全角1・半角0.5）。
 *
 * @param text 数える文字
 * @returns 幅（例：「IPv4とIPv6」は 2 + 1 + 2 = 5）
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
 * @param title ページの題名（「情報Ⅰ」など検索されそうな言葉が前に来る文）
 * @returns 「title｜スタディしけん」
 */
export function searchTitle(title: string): string {
  return `${title}｜${SITE_NAME}`;
}

/**
 * 「前の言葉＋名前＋後ろの言葉」の題名を、検索結果の幅（SEARCH_TITLE_MAX_WIDTH）に収める。
 * 入りきらないときは、名前の後ろを削って「…」を付けます（前の「情報Ⅰ」と後ろの「第1回」などは残す）。
 * 論点の名前には「1・2・4・8 と番号を付けると、足しても組合せを区別できる」のような長い文があるためです。
 *
 * @param head 前に置く言葉（例：「情報Ⅰ 」）
 * @param name 名前（長すぎるときに削るところ）
 * @param tail 後ろに置く言葉（例：「の練習問題 第1回」）
 * @returns 「｜スタディしけん」を付けても幅に収まる、ページの題名
 */
export function fitTitle(head: string, name: string, tail: string): string {
  const room = SEARCH_TITLE_MAX_WIDTH - titleWidth(searchTitle(`${head}${tail}`));
  if (titleWidth(name) <= room) return `${head}${name}${tail}`;
  let cut = "";
  for (const ch of name) {
    if (titleWidth(`${cut}${ch}…`) > room) break;
    cut += ch;
  }
  return `${head}${cut.trimEnd()}…${tail}`;
}

/**
 * 検索に載せるページの metadata（題名・説明・正規の URL・SNS のカード）を作る。
 *
 * ■ なぜページごとに openGraph・twitter まで書くのか
 *   Next.js の metadata は「浅い合成」です。ページで openGraph を書かないと、レイアウトの openGraph
 *   （サイト名と言語だけ）がそのまま使われ、og:url（シェアされたページの URL）が出ません。
 *   また、ページで openGraph を書くと、レイアウトの openGraph は丸ごと置き換わるので、サイト名・言語もここに書きます。
 *   画像は、そのページの場所に opengraph-image のファイルがあればそれが使われ（Next.js の決まり。ファイルのほうが優先）、
 *   なければ withImage でサイト共通の画像を指定します。
 *
 * ■ 正規の URL（canonical）
 *   「このページの本当の URL はこれです」と検索エンジンに伝える印。?topic=… や ?utm_source=… のようなクエリが付いた URL で
 *   開かれても、クエリのない URL を指すので、同じページが別々に数えられずに済みます。
 *   頭のドメインは layout.tsx の metadataBase（本番の https://study-shiken.com/joho1）。
 *
 * @param p.title ページの題名（後ろに「｜スタディしけん」が付く。付けたあとの幅が SEARCH_TITLE_MAX_WIDTH 以内）
 * @param p.description 説明（検索結果の題名の下に出る。120字まで）
 * @param p.path ページのパス（"/words" など。正規の URL と og:url になる）
 * @param p.withImage true ならサイト共通の SNS の画像を指定する（ページ専用の画像のファイルがないとき）
 * @param p.socialTitle SNS のカードの題名（省略すると検索結果の題名と同じ。記事は長い元の題名を出す）
 * @returns Next.js の metadata
 */
export function pageMetadata(p: { title: string; description: string; path: string; withImage?: boolean; socialTitle?: string }) {
  const fullTitle = searchTitle(p.title);
  const social = p.socialTitle ?? fullTitle;
  const og = p.withImage ? { images: [{ url: "/opengraph-image", width: 1200, height: 630 }] } : {};
  const tw = p.withImage ? { images: [{ url: "/twitter-image", width: 1200, height: 630 }] } : {};
  return {
    // absolute ＝ layout.tsx の title.template を使わず、この題名をそのまま <title> にする（Next.js の決まった書き方）
    title: { absolute: fullTitle },
    description: p.description,
    alternates: { canonical: pageUrl(p.path) },
    openGraph: { type: "website" as const, siteName: SITE_NAME, locale: "ja_JP", url: pageUrl(p.path), title: social, description: p.description, ...og },
    twitter: { card: "summary_large_image" as const, title: social, description: p.description, ...tw },
  };
}

/**
 * ページの正規の URL（canonical・og:url）。
 * トップ（"/"）だけは、サイトの住所をそのまま使う。"/" のままだと metadataBase とつないで「…/joho1/」（最後に / あり）になり、
 * Next.js がその住所を「/joho1」へ転送するので、正規の URL が転送先を指す形になってしまう（2026-12-21。docs/spec/23-path-migration.md）。
 *
 * @param path ページの道（例 "/mock"）
 * @returns metadata に渡す URL（トップはサイトの住所、ほかは道のまま）
 */
function pageUrl(path: string): string {
  return path === "/" ? SITE_ORIGIN : path;
}
