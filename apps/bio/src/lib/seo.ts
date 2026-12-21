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

import type { Metadata } from "next";

import { OG_ALT, OG_SIZE } from "./og-image";
import { APP_NAME, BIO_AUTHOR_TITLE, PORTAL_ORIGIN, SITE_NAME, SITE_ORIGIN } from "./brand";

/** スタディしけん全体の運営者（入口のサイトの ORGANIZATION と同じ @id） */
export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${PORTAL_ORIGIN}/#organization`,
  name: SITE_NAME,
  url: `${PORTAL_ORIGIN}/`,
  logo: `${PORTAL_ORIGIN}/icon.png`,
};

/*
  記事の書き手（Person）。名前は出さず、肩書きだけ（2026-11-23 開発者の決定）。
  肩書きは生物のサイト用の BIO_AUTHOR_TITLE（2026-11-29 開発者の決定。src/lib/brand.ts）。

  ■ @id を入口のもの（https://study-shiken.com/about#author）にしない理由
    @id は「どのページに書いても同じ1つのもの」を指す名札です。入口の /about の Person（同じ @id）は、
    肩書き（jobTitle）が「専門学校で情報処理技術者試験の授業を担当する教員」です。
    生物のページで同じ @id に別の jobTitle を書くと、検索エンジンからは「同じ人に肩書きが2つあり、食い違っている」と見えます。
    そこで生物のサイトでは、このサイトの中だけの @id（https://study-shiken.com/bio/#author。2026-12-21 までは https://bio.study-shiken.com/#author）にして、
    name と jobTitle をここに書きます。生物の5本の記事は、この同じ @id で「同じ書き手」だと伝わります。
    url（入口の /about）も付けません。付けると、入口の Person と同じ人だと読まれ、やはり肩書きが食い違うためです
    （画面の「運営者について」のリンクは、ふつうのリンクとして残します）。
*/
export const AUTHOR = {
  "@type": "Person",
  "@id": `${SITE_ORIGIN}/#author`,
  name: `${SITE_NAME} 運営者`,
  jobTitle: BIO_AUTHOR_TITLE,
};

/** このサイト（WebSite）。トップページに出す */
export const WEBSITE = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_ORIGIN}/#website`,
  name: `${APP_NAME}｜${SITE_NAME}`,
  url: SITE_ORIGIN, // 最後に / を付けない（/bio/ は /bio へ転送されるため）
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

/**
 * ふつうのページの metadata（題名・説明・正規の URL・SNS のカード）をまとめて作る（2026-11-29 の SEO の点検で足した）。
 *
 * ■ なぜまとめるか
 *   Next.js の metadata は「浅い合成」で、ページで openGraph を書くと、レイアウトの openGraph が丸ごと置き換わります。
 *   ページごとに書くと og:url（SNS で共有したときの正しい URL）や og:type の書き忘れが起きやすいので、
 *   この関数を通して、どのページにも同じ項目がそろうようにします。
 *   画像（og:image・twitter:image）は、サイト共通の画像（src/app/opengraph-image.tsx・twitter-image.tsx が作るもの）を書きます。
 *   決まった名前の画像のファイルは、同じフォルダのページ（トップ）には自動で付きますが、下の階層のページで openGraph を書くと
 *   付かなくなることが、2026-11-29 の点検で分かったためです（/mock・/practice・回・記事の一覧に og:image がなかった）。
 *   用語のページなど、自分のフォルダに opengraph-image を持つページは、ファイルの画像が優先されます（この関数は使っていない）。
 *
 * @param props.title 題名（layout.tsx の title.template で、後ろに「｜高校生物 演習」が付く）
 * @param props.description 説明（検索結果の題名の下に出る。120字まで）
 * @param props.path このページのパス（"/" から始まる。canonical と og:url に使う）
 * @param props.type og:type（記事は "article"、それ以外は "website"）
 * @returns Next.js の metadata
 */
export function pageMetadata({
  title,
  description,
  path,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: pageUrl(path) },
    openGraph: {
      type,
      siteName: SITE_NAME,
      locale: "ja_JP",
      url: pageUrl(path),
      title,
      description,
      images: [{ url: "/opengraph-image", ...OG_SIZE, alt: OG_ALT }],
    },
    twitter: { card: "summary_large_image", title, description, images: [{ url: "/twitter-image", ...OG_SIZE, alt: OG_ALT }] },
  };
}

/**
 * 検索に載せないページ（人ごとの記録・操作だけの画面・オフラインの案内）の metadata。
 *
 * noindex ＝ 検索結果に出さない。follow ＝ ページの中のリンクはたどってよい（ほかのページの評価は伝える）。
 * canonical は付けません。「このページを検索に載せたい正しい URL」を示す canonical と、noindex は意味が食い違うためです。
 * sitemap.xml にも載せません（src/app/sitemap.ts。E2E の seo.spec.ts で食い違いがないかを確かめる）。
 *
 * @param props.title 題名
 * @param props.description 説明（検索には出ないが、ブックマークや共有のときに使われる）
 * @returns Next.js の metadata
 */
export function noindexMetadata({ title, description }: { title: string; description: string }): Metadata {
  return { title, description, robots: { index: false, follow: true } };
}

/**
 * ページの正規の URL（canonical・og:url）。
 * トップ（"/"）だけは、サイトの住所をそのまま使う。"/" のままだと metadataBase とつないで「…/bio/」（最後に / あり）になり、
 * Next.js がその住所を「/bio」へ転送するので、正規の URL が転送先を指す形になってしまう（2026-12-21。docs/spec/23-path-migration.md）。
 *
 * @param path ページの道（例 "/mock"）
 * @returns metadata に渡す URL（トップはサイトの住所、ほかは道のまま）
 */
function pageUrl(path: string): string {
  return path === "/" ? SITE_ORIGIN : path;
}
