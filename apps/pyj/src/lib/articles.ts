/*
  ================================================================
  解説記事の一覧（題名・説明・公開日など）── Python 3 エンジニア認定実践試験
  ================================================================
  解説記事（/articles/<名前>）は、検索から来た人に「Python 3 実践試験はどんな試験か」「どう勉強するか」を説明し、
  このサイトの模擬試験や練習へ案内するためのページです。しくみは G検定のアプリ（apps/gk/src/lib/articles.ts）と同じです。

  ■ 2026-12-15（PY-5。開発者の指示「PY-5 の記事を進めて」）
    docs/spec/22-python-jissen.md 5章の PY-5 の行にある5本（試験の概要・章ごとの出題数・勉強のしかた・
    Python 3.14 で変わったところ・基礎試験との違い）を書きました。
    公開（PY-6）までは、サイト全体が noindex（src/lib/site.ts の indexable が false）なので、記事も検索には出ません。

  記事の本文は、1記事につき1つのファイル（src/app/articles/<名前>/page.tsx）に書きます。
  ここには「記事の一覧に必要な情報」だけをまとめ、記事の一覧・sitemap.xml・トップ・記事のページの題名と構造化データから読みます。

  ■ 記事を足すときの手順
    1. 下の ARTICLES に1件足す（slug は URL に使う名前。英小文字とハイフン）
    2. src/app/articles/<slug>/page.tsx を作る（ほかの記事のファイルを手本にする）
    3. 試験の制度・数字は協会の公式のページ、Python のことは Python の公式ドキュメントと PEP で確かめたことだけを書き、
       src/lib/sources.ts に URL と確認日を残して、記事の末尾に出典として載せる
    4. 説明（description）は 120 文字以内にする（articles.test.ts で確かめる）
    5. 問題プール（content/questions/）の問題の正解・解説は、記事に書かない（記事はだれでも読めるので、
       解く前に正解が見えてしまう。CLAUDE.md の「絶対に守るルール」1）。公式の例題・市販の問題集・主教材の文やコードも載せない
*/

import type { Tag } from "@study-shiken/roadmap/topics";
import type { Metadata } from "next";

import { articlePageMetadata } from "./seo";

/** 記事1本分の情報 */
export type ArticleMeta = {
  /** URL に使う名前（/articles/<slug>） */
  slug: string;
  /** 記事の題名（ページの見出し h1・記事の一覧・SNS のカードの題名・構造化データの headline に使う） */
  title: string;
  /**
   * 検索結果に出す短い題名（<title>。後ろに「｜スタディしけん」が付く）。
   * title は内容が分かるよう長めにしているので、そのままだと検索結果で後ろが「…」で切れる。
   * 検索されそうな言葉（Python 3 実践試験）を前に置き、付いたあとの幅が SEARCH_TITLE_MAX_WIDTH に収まるようにする（articles.test.ts で確かめる）。
   */
  seoTitle: string;
  /** 記事の説明（一覧と、検索結果の題名の下に出る。120文字まで） */
  description: string;
  /** 公開日（"2026-12-15" の形） */
  published: string;
  /** 最後に内容を変えた日（同じ形） */
  updated: string;
  /**
   * 記事が扱う分野（このサイトの分野の番号 1〜15。packages/cert-core/src/exam-spec.ts の PYJ。主教材の章の番号とは 7章から後でずれる）。
   * 記事の最後の「関連する記事」を決めるのに使う。
   * 試験の全体の話（概要・勉強のしかた・基礎試験との違い）は空にする（空どうしは、たがいに関連する記事にする）。
   */
  relatedDomains?: readonly number[];
  /**
   * 記事の話題（packages/roadmap の Tag）。記事の最後の「次のステップ」で、話題に合う練習の回と、
   * 範囲の重なるほかの試験を選ぶのに使う（packages/roadmap の recommendNext）。
   */
  tags?: readonly Tag[];
};

/** 説明（description）の長さの上限。検索結果では、長いと後ろが「…」で切れるため */
export const ARTICLE_DESCRIPTION_MAX_LENGTH = 120;

/** 分野（relatedDomains）の数。問題の出る15章（packages/cert-core/src/exam-spec.ts の PYJ の分野と同じ） */
export const DOMAIN_COUNT = 15;

/** 記事の題名と検索結果の題名の頭に付ける、試験の短い呼び方（articles.test.ts で確かめる） */
export const ARTICLE_TITLE_PREFIX = "Python 3 実践試験";

/**
 * 記事の一覧（上から順に、記事の一覧のページに並ぶ。並びは「読む順」：試験の全体 → 出題範囲 → 勉強の進め方 → テーマ別 → ほかの試験との比べ）。
 */
export const ARTICLES: ArticleMeta[] = [
  {
    slug: "pyj-overview",
    title: "Python 3 エンジニア認定実践試験とは？ 形式・問題数・合格ライン・受験料・申込のしかた",
    seoTitle: "Python 3 実践試験とは：形式・受験料・範囲",
    description:
      "Python 3 エンジニア認定実践試験の形式（75分・40問・選択問題）、合格ライン 70%、通年の CBT、受験料、申込のしかた、2026年12月1日からの主教材の改訂新版への切り替えを、協会の公式の情報でまとめました。",
    published: "2026-12-15",
    updated: "2026-12-15",
    tags: ["programming"],
  },
  {
    slug: "pyj-chapters",
    title: "Python 3 実践試験の出題範囲：章ごとの問題数と、出題されない章・節",
    seoTitle: "Python 3 実践試験の出題範囲と章ごとの問題数",
    description:
      "Python 3 実践試験の出題範囲を、主教材の19章ごとの問題数（出題のない4章と「除く」の節）で一覧にしました。問題の多い章と、章ごとの勉強のしかたも説明します。",
    published: "2026-12-15",
    updated: "2026-12-15",
    tags: ["programming"],
    relatedDomains: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  },
  {
    slug: "pyj-study-method",
    title: "Python 3 実践試験の勉強のしかた：勉強の順番・40問を75分で解く時間の配り方・コードを手で追う練習",
    seoTitle: "Python 3 実践試験の勉強方法と時間配分",
    description:
      "Python 3 実践試験の勉強のしかたを、範囲の確かめ方・章ごとの進め方・40問を75分で解く時間の配り方・コードの出力を手で追う練習と、実際に動かして確かめる方法に分けて説明します。",
    published: "2026-12-15",
    updated: "2026-12-15",
    tags: ["programming"],
  },
  {
    slug: "pyj-python314",
    title: "Python 3.14 で変わったところ：t-string・型ヒントの評価の遅延など、試験の範囲に関わる変更",
    seoTitle: "Python 3 実践試験と Python 3.14 の変更点",
    description:
      "Python 3.14 の変更のうち、Python 3 実践試験の範囲に関わるもの（t-string、型ヒントの評価の遅延、except の書き方、pathlib・datetime・re などの変更）を、自作のコードと実行結果で説明します。",
    published: "2026-12-15",
    updated: "2026-12-15",
    tags: ["programming"],
    // 例外処理（分野3）・型ヒント（分野5）・テキスト（分野6）・日付（分野7）・データ型（分野8）・OS（分野9）・ファイル（分野10）・
    // データ形式（分野11）・インターネット（分野12）・テスト（分野13）
    relatedDomains: [3, 5, 6, 7, 8, 9, 10, 11, 12, 13],
  },
  {
    slug: "pyj-vs-kiso",
    title: "Python 3 実践試験と基礎試験の違い：範囲・時間・受験料・主教材・受ける順番",
    seoTitle: "Python 3 実践試験と基礎試験の違い",
    description:
      "Python 3 エンジニア認定の実践試験と基礎試験を、出題範囲・問題数と時間・合格ライン・受験料・主教材で比べます。協会の受験ステップの例と、どちらから受けるかの考え方もまとめました。",
    published: "2026-12-15",
    updated: "2026-12-15",
    tags: ["programming"],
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
 * 記事の最後の一覧を「関連する記事」と「ほかの記事」に分ける（G検定のアプリの splitRelatedArticles と同じ考え方）。
 * 分野（relatedDomains）が1つでも重なる記事、または、どちらも分野を持たない記事（試験の全体の話）どうしを「関連する」とする。
 *
 * @param slug 今読んでいる記事の名前
 * @returns related ＝ 関連する記事（重なりの多い順）、others ＝ それ以外（ARTICLES の順）。どちらにも今の記事は入らない
 */
export function splitRelatedArticles(slug: string): { related: ArticleMeta[]; others: ArticleMeta[] } {
  const mine = getArticle(slug).relatedDomains ?? [];
  const candidates = ARTICLES.filter((a) => a.slug !== slug);
  const score = (a: ArticleMeta): number => {
    const theirs = a.relatedDomains ?? [];
    if (mine.length === 0 && theirs.length === 0) return 1;
    return theirs.filter((d) => mine.includes(d)).length;
  };
  // sort は安定（同じ値なら元の順のまま）なので、同じ強さの記事は読む順に並ぶ
  const related = candidates.filter((a) => score(a) > 0).sort((a, b) => score(b) - score(a));
  return { related, others: candidates.filter((a) => score(a) === 0) };
}

/**
 * "2026-12-15" を「2026年12月15日」にする（new Date() を使わないのは、時刻の地域の設定で日付がずれないようにするため）。
 *
 * @param iso "2026-12-15" の形の日付
 * @returns 「2026年12月15日」の形の文字
 */
export function formatArticleDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}

/**
 * 記事のページの metadata（題名・説明・正規の URL・SNS のカード）を作る。
 * 検索結果の題名は短い seoTitle、SNS のカードの題名は、内容がよく分かる長い title にする（SNS のカードは2行まで出せるため）。
 *
 * @param slug 記事の名前
 * @returns Next.js の metadata
 */
export function articleMetadata(slug: string): Metadata {
  const a = getArticle(slug);
  return articlePageMetadata({
    title: a.seoTitle,
    socialTitle: a.title,
    description: a.description,
    path: `/articles/${a.slug}`,
    published: a.published,
    modified: a.updated,
  });
}
