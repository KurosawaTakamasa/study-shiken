/*
  ================================================================
  検索エンジン向けの設定（SEO）をまとめたもの
  ================================================================
  SEO（Search Engine Optimization）＝ Google などの検索で、このサイトを見つけてもらいやすくする工夫。
  ここでは、どのページにも共通する決まりを関数と定数にしています。

    - publicPage … 検索に出したいページの metadata（題名・説明・正規の URL）を作る
    - privatePage … 検索に出さないページの metadata（題名・説明・noindex）を作る（2026-11-29）
    - seoTitle   … 題名の後ろに付けるサイトの名前を決める（2026-11-29）
    - NOINDEX    … 検索に出さないページ（解答画面・結果・マイページなど）に付ける設定
    - NOINDEX_FOLLOW … 検索には出さないが、ページの中のリンクはたどってほしいページ（セットの開始画面）に付ける設定
    - SITEMAP_PAGES … sitemap.xml（src/app/sitemap.ts）に載せるページの一覧
    - ORGANIZATION … 構造化データ（JSON-LD）に書く「このサイトの運営者」（名前・URL・ロゴ）

  ■ 正規の URL（canonical）とは
    同じ中身のページが、別の URL（例：末尾に ?ref=x が付いたもの）でも開けるとき、
    「このページの本当の URL はこれです」と検索エンジンに伝える印です。評価が分散しないようにします。
    ルートのレイアウトに書くと全ページが同じ URL（/）を名乗ってしまうので、ページごとに書きます。

  ■ 検索に出さないページ（noindex）
    解答の途中や結果、マイページ、ログインなどは、人によって中身が違うか、検索から来ても役に立たないページです。
    robots.txt で「読まないで」とすると、検索エンジンはページの中の noindex を読めなくなり、
    URL だけが検索結果に残ることがあります。そこで robots.txt では止めず、ページに noindex を付けます。
*/

import type { Metadata } from "next";

// "./brand" と相対パスにしているのは、articles.ts 経由で単体テストや E2E テストからも読めるようにするため
import { AUTHOR_TITLE, OG_TITLE, PORTAL_ORIGIN, SITE_NAME, SITE_ORIGIN } from "./brand";

/*
  SNS のカードの画像の大きさとパス（src/lib/og-image.tsx の OG_SIZE と同じ 1200×630）。
  og-image.tsx から読まずにここへ書いているのは、あちらは画像を作るためのファイル（フォントの読み込みなど）で、
  metadata や記事の一覧を読むだけの場所にまで、その処理を持ち込まないためです。
  記事（src/lib/articles.ts の articleMetadata）と共通のページ（publicPage）で同じ定数を使います。
*/
export const OG_IMAGE_SIZE = { width: 1200, height: 630 };
export const OG_IMAGE_ALT = OG_TITLE;
export const SITE_OG_IMAGE_PATH = "/opengraph-image";
export const SITE_TWITTER_IMAGE_PATH = "/twitter-image";

/**
 * 検索結果の説明（meta description）の長さの目安（2026-11-29 SEO の点検で、記事以外のページにも広げた）。
 * Google の検索結果では、日本語の説明はおよそ 120 字を超えると後ろが「…」で切れることが多いので、
 * どのページもこの長さに収めます（src/lib/seo.test.ts と tests/e2e/seo.spec.ts で確かめる）。
 * 記事の説明の上限（src/lib/articles.ts の ARTICLE_DESCRIPTION_MAX_LENGTH）も、この値を使います。
 */
export const SEO_DESCRIPTION_MAX_LENGTH = 120;

/**
 * ページの題名（<title>）を、サイト共通の決まりに合わせて作る（2026-11-29 SEO の点検）。
 *
 * ■ 決まり
 *   ふだんは layout.tsx の title.template で、後ろに「｜基本情報技術者試験｜スタディしけん」が付きます。
 *   ただし、題名にもう「基本情報」が入っているとき（記事の多くと、/playground など）は、
 *   後ろの「基本情報技術者試験」は同じ言葉のくり返しになるので外し、「｜スタディしけん」だけを付けます。
 * ■ なぜ短くするのか
 *   検索結果の題名は、全角でおよそ 30 字を超えると後ろが切れます。記事の題名は 30〜40 字あり、
 *   後ろに 17 字を足すと 50〜60 字になっていました。言葉のくり返しを外すと、10 字ほど短くなり、
 *   サイトの名前まで読まれやすくなります。検索される言葉（基本情報・科目B）は、どちらの形でも題名の前のほうにあります。
 * ■ absolute とは
 *   Next.js の metadata の title に { absolute: "…" } を渡すと、レイアウトの template を使わず、その文字をそのまま題名にします
 *   （node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md の title）。
 *
 * @param title ページの題名（サイトの名前を付ける前のもの）
 * @returns Next.js の metadata の title に入れる値
 */
export function seoTitle(title: string): NonNullable<Metadata["title"]> {
  return title.includes("基本情報") ? { absolute: `${title}｜${SITE_NAME}` } : title;
}

/**
 * 検索結果の説明文を、決まった長さ（SEO_DESCRIPTION_MAX_LENGTH）に収める（2026-11-29）。
 * 長いときは、入りきる分で切って「…」を付けます。
 *
 * @param text もとの文
 * @param max いちばん長くて何字にするか（省略したら 120）
 * @returns max 字以内の文
 */
export function clampDescription(text: string, max = SEO_DESCRIPTION_MAX_LENGTH): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

/**
 * 検索に出さないページの metadata を作る（2026-11-29 SEO の点検）。
 *
 * それまで、ログイン・マイページ・結果などのページは説明（description）を書いておらず、
 * トップページの説明がそのまま全部のページに付いていました。検索には出さないページですが、
 * リンクを貼られたときやブラウザの履歴などで中身と違う説明が出ないよう、ページごとに短い説明を書きます。
 * 正規の URL（canonical）は付けません。検索に出さないページなので、検索エンジンに伝える必要がないためです。
 *
 * @param title ページの題名
 * @param description そのページの短い説明
 * @param robots 検索に出さない設定（ふつうは NOINDEX。中のリンクをたどってほしいページは NOINDEX_FOLLOW）
 */
export function privatePage(
  title: string,
  description: string,
  // NOINDEX はこのファイルの下のほうで決めているが、既定の値は関数を呼んだときに読むので、ここで使える
  robots: Metadata["robots"] = NOINDEX,
): Metadata {
  return { title, description, robots };
}

/**
 * 検索に出したいページの metadata を作る。
 *
 * openGraph と twitter もここでページごとに設定しているのは、Next.js の metadata が「浅い合成」だからです
 * （node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md）。
 * layout.tsx に書いた openGraph・twitter をそのまま引き継ぐと、/mock や /playground を SNS でシェアしても
 * トップページ用の題名（OG_TITLE）と説明（TAGLINE）が出てしまいます。
 * そこで、ページごとの題名・説明・URL を入れつつ、サイト共通の画像（opengraph-image / twitter-image）を指定します。
 *
 * @param path ページの URL のパス（例："/mock"）。正規の URL になる（頭のドメインは layout.tsx の metadataBase が付ける）
 * @param title ページの題名（layout.tsx の title.template で、後ろにサイトの名前が付く）
 * @param description 検索結果の題名の下に出る説明（120文字くらいまでが表示されやすい）
 */
export function publicPage(
  path: string,
  title: string,
  description: string,
): Metadata {
  return {
    title: seoTitle(title), // 題名に「基本情報」が入っていれば、後ろの「基本情報技術者試験」を付けない（上の seoTitle）
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "ja_JP",
      url: path,
      title,
      description,
      images: [
        { url: SITE_OG_IMAGE_PATH, ...OG_IMAGE_SIZE, alt: OG_IMAGE_ALT },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [
        { url: SITE_TWITTER_IMAGE_PATH, ...OG_IMAGE_SIZE, alt: OG_IMAGE_ALT },
      ],
    },
  };
}

/**
 * 検索に出さないページに付ける設定。
 * index: false ＝ 検索結果に載せない。follow: false ＝ このページの中のリンクもたどらなくてよい。
 */
export const NOINDEX: Metadata["robots"] = { index: false, follow: false };

/**
 * 検索には出さないが、ページの中のリンクはたどってほしいページに付ける設定（<meta name="robots" content="noindex, follow">）。
 *
 * 2026-11-21 から、セットの開始画面（/sets/<セットID>）に付けます（開発者の決定）。
 * どの回も中身が「分野と難易度の内訳」だけで互いによく似ていて、Search Console で「クロール済み - インデックス未登録」に
 * たくさん出ていたためです。かわりに、模擬試験・練習の一覧（/mock・/practice）に各回の内訳をまとめ、そちらを検索に出します。
 * follow にしておくのは、開始画面から記事や一覧へのリンクを、検索エンジンにたどってもらうためです。
 */
export const NOINDEX_FOLLOW: Metadata["robots"] = {
  index: false,
  follow: true,
};

/** sitemap.xml に載せるページ（解説記事と今日の1問の問題ページは、sitemap.ts でそれぞれの一覧から足す。セットの開始画面は載せない〈2026-11-21〉） */
export const SITEMAP_PAGES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/mock", priority: 0.9 },
  { path: "/practice", priority: 0.9 },
  { path: "/single", priority: 0.7 },
  { path: "/articles", priority: 0.7 },
  { path: "/playground", priority: 0.7 },
  { path: "/q", priority: 0.7 }, // 今日の1問の一覧（2026-11-16）。配信した問題のページへの入口
  { path: "/about", priority: 0.3 }, // 運営者について（2026-11-23）
  // 利用規約・プライバシーポリシーは、2026-11-29 に入口のサイトへ移した（入口の sitemap に載る）
];

/**
 * 構造化データ（JSON-LD。src/components/JsonLd.tsx）に書く「このサイトの運営者（Organization）」。
 *
 * ■ 1つにまとめる理由（2026-11-18 の SEO の更新）
 *   以前は、アプリの説明（WebApplication の provider）や記事（Article の author・publisher）に、
 *   名前と URL をそれぞれ書いていました。書く場所ごとに中身がずれると、検索エンジンが別の運営者だと思うおそれがあるので、
 *   ここに1つだけ書いて、どこでもこれを使います。トップページ（src/app/page.tsx）では、これを単独でも出します。
 * ■ @id とは
 *   「この Organization の名札」です。同じ @id のものは同じ運営者だと、検索エンジンに伝わります。
 *   ページの URL の後ろに #organization を付けた形は、よく使われる書き方です（実在のページを指す必要はない）。
 * ■ logo（ロゴ）
 *   Google の検索結果に、サイトのロゴとして出ることがある画像です。
 *   新しく画像は作らず、今あるアイコン（src/app/icon.png。192×192。Next.js が /icon.png として出す）を使います。
 *   Google は 112×112 以上の画像を求めているので、この大きさで足ります。
 */
/*
 * ■ 2026-11-29 の変更：運営者はスタディしけん全体で1つ
 *   入口（study-shiken.com）・AWS AI のサイトと同じ @id・URL にそろえました。@id が同じなら、
 *   検索エンジンは「3つのサイトの運営者は同じ」と分かるためです（アイコンは3つのサイトで同じ画像）。
 */
export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${PORTAL_ORIGIN}/#organization`,
  name: SITE_NAME,
  url: `${PORTAL_ORIGIN}/`,
  logo: `${PORTAL_ORIGIN}/icon.png`,
};

/**
 * 構造化データに書く「記事の書き手（Person）」（2026-11-23 の SEO の更新）。
 *
 * ■ なぜ書き手を書くのか
 *   Google は、だれがどんな経験をもとに書いたかを、ページの信頼性を判断する材料の1つにしています。
 *   以前は、記事の著者（author）にサイトの運営者（ORGANIZATION）を書いていましたが、
 *   「専門学校で試験の授業を担当している教員が書いた」ことが伝わるよう、人（Person）にしました。
 * ■ 名前は出さない（開発者の決定）
 *   name には肩書きの代わりの呼び名（「スタディしけん 運営者」）を書き、jobTitle に肩書きを書きます。
 *   url は運営者のページ（/about）で、そこに同じ肩書きと、このサイトの作り方を書いています。
 */
export const AUTHOR = {
  "@type": "Person",
  "@id": `${SITE_ORIGIN}/about#author`,
  name: `${SITE_NAME} 運営者`,
  jobTitle: AUTHOR_TITLE,
  url: `${SITE_ORIGIN}/about`,
};

/**
 * よくある質問の構造化データ（FAQPage）を作る（2026-11-29。トップページの「よくある質問」と同じ配列から作る）。
 *
 * @param items 質問と答えの並び（src/lib/faq.ts の FAQ）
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
