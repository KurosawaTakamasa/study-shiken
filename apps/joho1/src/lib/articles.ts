/*
  ================================================================
  解説記事の一覧（題名・説明・公開日など）── 共通テスト「情報Ⅰ」（docs/spec/12-joho1.md 11章）
  ================================================================
  解説記事（/articles/<名前>）は、検索から来た人に「共通テスト『情報Ⅰ』はどんな試験か」「どう勉強するか」を説明し、
  このサイトの模擬試験・論点の練習・用語へ案内するためのページです。
  しくみは AWS AI のアプリ（apps/aif/src/lib/articles.ts）と同じで、「関連する記事」を決める手がかりだけを、
  AWS の試験の分野（1〜5）から、学習指導要領の『情報Ⅰ』の4つの分野（1〜4。packages/joho1-core/src/topics.ts の AREAS）に変えています。

  記事の本文は、1記事につき1つのファイル（src/app/articles/<名前>/page.tsx）に書きます。
  ここには「記事の一覧に必要な情報」だけをまとめ、記事の一覧・記事のページの題名と構造化データから読みます。

  ■ 記事を足すときの手順
    1. 下の ARTICLES に1件足す（slug は URL に使う名前。英小文字とハイフン）
    2. src/app/articles/<slug>/page.tsx を作る（ほかの記事のファイルを手本にする）
    3. 試験の制度・日程・時間・配点・プログラム表記の決まりは、大学入試センター・文部科学省の公式の資料で
       確かめたことだけを書き、記事の末尾に出典と確認日を載せる
       （大問の形〈第1問〜第4問の配点〉は公式の発表ではないので、「これまでの試験の形」と分かるように書く）
    4. 説明（description）は 120 文字以内にする（articles.test.ts で確かめる）
    5. 問題プール（content/questions/）の問題の正解・解説は、記事に書かない（だれでも読めるので、解く前に正解が見えてしまう。
       CLAUDE.md の「絶対に守るルール」1）
    6. 過去問の本文・図・数値・場面、試作問題の例のプログラム、教材・指導要領の文は写さない（著作権。12-joho1.md 9章）。
       例のプログラムやデータは自分で作り、計算を確かめてから載せる
*/

import type { Tag } from "@study-shiken/roadmap/topics";
import type { Metadata } from "next";

import { SITE_NAME } from "./brand";
import { searchTitle } from "./seo";

/** 記事1本分の情報 */
export type ArticleMeta = {
  /** URL に使う名前（/articles/<slug>） */
  slug: string;
  /** 記事の題名（ページの見出し h1・記事の一覧・構造化データの headline に使う） */
  title: string;
  /**
   * 検索結果に出す短い題名（2026-11-29 の SEO の点検で足した）。後ろに「｜スタディしけん」が付く。
   * 見出しの題名（title）は中身がよく分かるよう長めですが、検索結果では全角でおよそ30字ぶりを超えると「…」で切れるので、
   * 検索されそうな言葉（「情報Ⅰ」・テーマの名前）を前に置いた短い形を別に持ちます。
   * 「｜スタディしけん」を付けた幅が src/lib/seo.ts の SEARCH_TITLE_MAX_WIDTH 以内（articles.test.ts で確かめる）。
   * SNS のカードには、長い元の題名（title）を出します（カードは題名を2行まで出せるため）。
   */
  seoTitle: string;
  /** 記事の説明（一覧と、検索結果の題名の下に出る。120文字まで） */
  description: string;
  /** 公開日（"2026-11-29" の形） */
  published: string;
  /** 最後に内容を変えた日（同じ形） */
  updated: string;
  /**
   * 記事が扱う、学習指導要領の『情報Ⅰ』の分野（1〜4）。記事の最後の「関連する記事」を決めるのに使う。
   *   1 情報社会の問題解決／2 コミュニケーションと情報デザイン／
   *   3 コンピュータとプログラミング／4 情報通信ネットワークとデータの活用
   * 試験の全体の話（試験の形・勉強法）は空にする（空どうしは、たがいに関連する記事にする）。
   */
  relatedAreas?: readonly number[];
  /**
   * 記事の話題（packages/roadmap の Tag。G-4。2026-12-06）。記事の最後の「次のステップ」で、
   * 話題に合う練習の回と、範囲の重なるほかの試験を選ぶのに使う（packages/roadmap の recommendNext）。
   * 書かないときは、この試験の話題（roadmap の nodes.ts の tags）を使う。
   */
  tags?: readonly Tag[];
};

/** 説明（description）の長さの上限。検索結果では、長いと後ろが「…」で切れるため */
export const ARTICLE_DESCRIPTION_MAX_LENGTH = 120;

/** 記事の一覧（上から順に、記事の一覧のページに並ぶ。並びは「読む順」） */
export const ARTICLES: ArticleMeta[] = [
  // 並びは「読む順」：試験の全体 → 分野ごとの頻出テーマ（プログラム → データ → デザインとネットワーク） → 勉強の進め方
  {
    slug: "joho1-overview",
    title: "共通テスト「情報Ⅰ」とは？ 試験の日程・時間・配点と大問の形",
    seoTitle: "共通テスト情報Ⅰとは？日程・時間・配点と大問の形",
    description:
      "共通テスト「情報Ⅰ」は60分・100点。2027年の試験の日程と時間割、出題の方針、これまでの試験の大問の形（第1問〜第4問）を、大学入試センターの資料をもとにまとめました。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["programming", "algorithm", "data", "network", "security"],
  },
  {
    slug: "joho1-program-notation",
    title: "共通テスト「情報Ⅰ」のプログラム表記の読み方：添字は0から？ ÷と％、繰り返しの｜と⎿",
    seoTitle: "情報Ⅰのプログラム表記の読み方：添字・÷と％",
    description:
      "情報Ⅰのプログラム表記（共通テスト用プログラム表記）の読み方。配列の添字の始まり、÷と％の違い、条件分岐と繰り返しの｜と⎿、表示するの使い方を、自作の例でたどります。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["programming", "algorithm"],
    relatedAreas: [3],
  },
  {
    slug: "joho1-data-analysis",
    title: "情報Ⅰ データの活用（第4問型）の頻出テーマ：箱ひげ図・四分位数・散布図と相関係数・回帰直線と残差",
    seoTitle: "情報Ⅰ データの活用：箱ひげ図・相関係数・回帰直線",
    description:
      "情報Ⅰのデータの活用でよく問われる、箱ひげ図と四分位数、散布図と相関係数、回帰直線と残差、相関と因果の違いを、自作の例と計算で説明します。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["data"],
    relatedAreas: [4],
  },
  {
    slug: "joho1-design-network",
    title: "情報Ⅰ 情報デザインとネットワークの頻出テーマ：データ量の計算・圧縮・ユニバーサルデザイン・IPアドレスとDNS・セキュリティ",
    seoTitle: "情報Ⅰ 情報デザインとネットワークの頻出テーマ",
    description:
      "情報Ⅰの画像・音のデータ量の計算、可逆圧縮と非可逆圧縮、ユニバーサルデザイン、IPアドレスとDNS、情報セキュリティの3要素と認証を、計算の例つきでまとめました。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["network", "security"],
    relatedAreas: [1, 2, 4],
  },
  {
    slug: "joho1-study-plan",
    title: "共通テスト「情報Ⅰ」の勉強法：試験までの時期ごとの進め方と分野の配分",
    seoTitle: "共通テスト情報Ⅰの勉強法：時期ごとの進め方と配分",
    description:
      "共通テスト「情報Ⅰ」の勉強の進め方。試験までの時期ごとにやること、配点から考える分野の配分、模擬試験・論点の練習・用語の使い分けを提案します。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["programming", "algorithm", "data", "network", "security"],
  },
];

/**
 * 名前（slug）から記事の情報を探す。見つからないときはエラーにする（一覧に足し忘れたときに、ビルドで気づけるように）。
 *
 * @param slug 記事の名前
 * @returns 記事の情報
 */
export function getArticle(slug: string): ArticleMeta {
  const article = ARTICLES.find((a) => a.slug === slug);
  if (!article) throw new Error(`記事 ${slug} が src/lib/articles.ts の ARTICLES にありません`);
  return article;
}

/**
 * 記事の最後の一覧を「関連する記事」と「ほかの記事」に分ける（AWS AI のアプリの splitRelatedArticles と同じ考え方）。
 * 分野（relatedAreas）が1つでも重なる記事、または、どちらも分野を持たない記事（試験の全体の話）どうしを「関連する」とする。
 *
 * @param slug 今読んでいる記事の名前
 * @returns related ＝ 関連する記事（重なりの多い順）、others ＝ それ以外（ARTICLES の順）。どちらにも今の記事は入らない
 */
export function splitRelatedArticles(slug: string): { related: ArticleMeta[]; others: ArticleMeta[] } {
  const mine = getArticle(slug).relatedAreas ?? [];
  const candidates = ARTICLES.filter((a) => a.slug !== slug);
  // 関係の強さ＝重なる分野の数（どちらも分野なしなら 1）。0 なら「ほかの記事」に回す
  const score = (a: ArticleMeta): number => {
    const theirs = a.relatedAreas ?? [];
    if (mine.length === 0 && theirs.length === 0) return 1;
    return theirs.filter((d) => mine.includes(d)).length;
  };
  // sort は安定（同じ値なら元の順のまま）なので、同じ強さの記事は読む順に並ぶ
  const related = candidates.filter((a) => score(a) > 0).sort((a, b) => score(b) - score(a));
  return { related, others: candidates.filter((a) => score(a) === 0) };
}

/**
 * 回のページ（/sets/<ID>）の下と、結果の画面に出す「関連する解説記事」を選ぶ（2026-12-01 の UI の点検で足した。
 * AWS AI のアプリの articlesForSet と同じ考え方）。
 * 問題を解いた人が、その分野の解説を読みに行けるようにするためと、記事と回のページをたがいにリンクでつなぐためです
 * （検索エンジンは、リンクをたどってページどうしの関係を知る）。
 *
 * @param area 論点の練習ならその論点の分野（1〜4）。模擬試験（全分野から出る）は undefined
 * @returns 分野の練習 … その分野を扱う記事。模擬試験 … 試験の全体の話の記事（概要・勉強法）。どちらも ARTICLES の順
 */
export function articlesForArea(area: number | undefined): ArticleMeta[] {
  if (area === undefined) return ARTICLES.filter((a) => (a.relatedAreas ?? []).length === 0);
  return ARTICLES.filter((a) => (a.relatedAreas ?? []).includes(area));
}

/**
 * "2026-11-29" を「2026年11月29日」にする（new Date() を使わないのは、時刻の地域の設定で日付がずれないようにするため）。
 *
 * @param iso "2026-11-29" の形の日付
 * @returns 「2026年11月29日」の形の文字
 */
export function formatArticleDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}

/**
 * "2026-11-29" を、時刻と時差まで入れた形（"2026-11-29T00:00:00+09:00"）にする。
 * 構造化データ（Article の datePublished など）と og の公開日に使います。
 * Google は、日付だけだと時差（どの国の時刻か）が分からないので、時差まで書くことをすすめているためです。
 * このサイトは日本の時刻（日本標準時 ＝ +09:00）で書いているので、その日の 0 時にします。
 *
 * @param iso "2026-11-29" の形の日付
 * @returns "2026-11-29T00:00:00+09:00" の形の文字
 */
export function articleDateTime(iso: string): string {
  return `${iso}T00:00:00+09:00`;
}

/**
 * 記事のページの metadata（題名・説明・正規の URL・SNS のカード）を作る。
 * Next.js の metadata は「浅い合成」（ページで openGraph を書くと、レイアウトの openGraph が丸ごと置き換わる）なので、
 * サイト名・言語・画像もここに書く（画像はサイト共通の src/app/opengraph-image.tsx・twitter-image.tsx が作るもの）。
 * 検索結果の題名は短い題名（seoTitle）に「｜スタディしけん」を付けたもの（ほかのページと同じ決まり。src/lib/seo.ts の searchTitle）。
 * SNS のカードの題名は、長い元の題名（title）にする（カードは題名を2行まで出せ、記事の中身が分かりやすいため）。
 *
 * @param slug 記事の名前
 * @returns Next.js の metadata
 */
export function articleMetadata(slug: string): Metadata {
  const a = getArticle(slug);
  const path = `/articles/${a.slug}`;
  return {
    // absolute ＝ layout.tsx の title.template を使わず、この題名をそのまま <title> にする
    title: { absolute: searchTitle(a.seoTitle) },
    description: a.description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      locale: "ja_JP",
      url: path,
      title: a.title,
      description: a.description,
      publishedTime: articleDateTime(a.published),
      modifiedTime: articleDateTime(a.updated),
      images: [{ url: "/opengraph-image", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: a.title,
      description: a.description,
      images: [{ url: "/twitter-image", width: 1200, height: 630 }],
    },
  };
}
