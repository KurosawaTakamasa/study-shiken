/*
  ================================================================
  解説記事の一覧（題名・説明・公開日など）── AWS 認定 ソリューションアーキテクト アソシエイト（2026-12-03 の SEO の対策。AWS-9）
  ================================================================
  解説記事（/articles/<名前>）は、検索から来た人に「SAA-C03 はどんな試験か」「どう勉強するか」を説明し、
  このサイトの模擬試験や練習へ案内するためのページです。しくみは AWS AI のアプリ（apps/aif/src/lib/articles.ts）と同じです。

  記事の本文は、1記事につき1つのファイル（src/app/articles/<名前>/page.tsx）に書きます。
  ここには「記事の一覧に必要な情報」だけをまとめ、記事の一覧・sitemap.xml・トップ・記事のページの題名と構造化データから読みます
  （同じ題名を何か所にも書くと、直し忘れて食い違うため）。

  ■ 記事を足すときの手順
    1. 下の ARTICLES に1件足す（slug は URL に使う名前。英小文字とハイフン）
    2. src/app/articles/<slug>/page.tsx を作る（ほかの記事のファイルを手本にする）
    3. 試験の制度・数字・AWS のサービスのことは、AWS の公式のページで確かめたことだけを書き、
       src/lib/aws-sources.ts に出典を足して、記事の末尾に出典と確認日を載せる
    4. 説明（description）は 120 文字以内、検索結果の題名は幅の上限以内にする（articles.test.ts で確かめる）
    5. 問題プール（content/questions/）の問題の正解・解説は、記事に書かない（記事はだれでも読めるので、
       解く前に正解が見えてしまう。CLAUDE.md の「絶対に守るルール」1）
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
   * 検索されそうな言葉（SAA・SAA-C03）を前に置き、付いたあとの幅が SEARCH_TITLE_MAX_WIDTH に収まるようにする（articles.test.ts で確かめる）。
   */
  seoTitle: string;
  /** 記事の説明（一覧と、検索結果の題名の下に出る。120文字まで） */
  description: string;
  /** 公開日（"2026-12-03" の形） */
  published: string;
  /** 最後に内容を変えた日（同じ形） */
  updated: string;
  /**
   * 記事が扱う分野（1〜4）。記事の最後の「関連する記事」を決めるのに使う。
   * 試験の全体の話（概要・合格点・勉強法）は空にする（空どうしは、たがいに関連する記事にする）。
   */
  relatedDomains?: readonly number[];
  /**
   * 記事の話題（packages/roadmap の Tag。G-4。2026-12-06）。記事の最後の「次のステップ」で、
   * 話題に合う練習の回と、範囲の重なるほかの試験を選ぶのに使う（packages/roadmap の recommendNext）。
   * 書かないときは、この試験の話題（roadmap の nodes.ts の tags）を使う。
   */
  tags?: readonly Tag[];
};

/** 説明（description）の長さの上限。検索結果では、長いと後ろが「…」で切れるため */
export const ARTICLE_DESCRIPTION_MAX_LENGTH = 120;

/** 記事の一覧（上から順に、記事の一覧のページに並ぶ。並びは「読む順」：試験の全体 → 出題範囲 → 合格点 → 勉強の進め方 → テーマ別の記事） */
export const ARTICLES: ArticleMeta[] = [
  {
    slug: "saa-overview",
    title: "AWS 認定 ソリューションアーキテクト アソシエイト（SAA-C03）とは？ 試験の形式・4つの分野・合格点・受け方",
    seoTitle: "AWS SAA（SAA-C03）とは？試験の形式と合格点",
    description:
      "AWS 認定 ソリューションアーキテクト アソシエイト（SAA-C03）は、65問・130分で、720点以上が合格の試験です。試験の形式・4つの分野・合格の条件・受験料・受け方を、AWS の公式資料をもとにまとめました。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["cloud", "security", "network"],
  },
  {
    slug: "saa-domains",
    title: "SAA-C03 の出題範囲：4つの分野（セキュア・レジリエント・高パフォーマンス・コスト最適化）で問われること",
    seoTitle: "SAA-C03 の出題範囲：4つの分野で問われること",
    description:
      "SAA-C03 の4つの分野（セキュア 30%・レジリエント 26%・高パフォーマンス 24%・コスト最適化 20%）のタスクと、学ぶときの要点を、AWS の試験ガイドをもとに表でまとめました。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["cloud", "security", "network"],
    relatedDomains: [1, 2, 3, 4],
  },
  {
    slug: "saa-passing-score",
    title: "SAA-C03 の合格点 720 の意味：スケールスコアと採点のしくみ",
    seoTitle: "SAA-C03 の合格点 720 の意味とスケールスコア",
    description:
      "SAA-C03 は 100〜1,000 のスコアで 720 以上が合格です。換算スコア・分野ごとの足切りがない補整型の採点・採点されない15問のしくみと、練習での目標の立て方を説明します。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["cloud", "security", "network"],
  },
  {
    slug: "saa-study-method",
    title: "AWS SAA の勉強の進め方：要件と「最優先の制約」の読み方と、練習から模擬試験への順番",
    seoTitle: "AWS SAA の勉強法：要件と制約の読み方",
    description:
      "SAA-C03 の問題は、どの選択肢も動きそうに見えるのが特徴です。要件と「最優先の制約」の読み方と、分野別の練習・1問ずつ・模擬試験を使う勉強の進め方を提案します。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["cloud", "security", "network"],
  },
  {
    slug: "saa-iam-policy",
    title: "SAA の IAM ポリシーの読み方：JSON の要素・評価の順序（明示的な Deny → Allow → 暗黙的な拒否）・SCP と境界",
    seoTitle: "SAA の IAM ポリシーの読み方と評価の順序",
    description:
      "IAM ポリシーの JSON（Effect・Action・Resource・Condition・Principal）の読み方と、明示的な Deny が優先される評価の順序、SCP・アクセス許可の境界の効き方を、例を読みながら説明します。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["security"],
    relatedDomains: [1],
  },
  {
    slug: "saa-s3-storage-classes",
    title: "SAA の S3 ストレージクラスの選び方：取り出しの速さ・最小保存期間・Intelligent-Tiering・ライフサイクル",
    seoTitle: "SAA の S3 ストレージクラスの違いと選び方",
    description:
      "S3 Standard・Standard-IA・One Zone-IA・Intelligent-Tiering・Glacier を、取り出しの速さ・AZ の数・最小保存期間で比べ、ライフサイクルの決まりと問題の読み方をまとめました。",
    published: "2026-12-07",
    updated: "2026-12-07",
    tags: ["cloud"],
    relatedDomains: [4],
  },
  {
    slug: "saa-rds-multi-az-read-replica",
    title: "SAA の RDS マルチ AZ とリードレプリカの違い：可用性と読み取りの性能、Aurora レプリカと Aurora Global Database",
    seoTitle: "SAA の RDS マルチ AZ とリードレプリカの違い",
    description:
      "RDS のマルチ AZ（同期・スタンバイは読めない）とリードレプリカ（非同期・読み取り用）の違いと、Aurora レプリカ・Aurora Global Database の使い分けを、要件の合図の言葉とあわせて表でまとめました。",
    published: "2026-12-07",
    updated: "2026-12-07",
    tags: ["database", "cloud"],
    relatedDomains: [2, 3],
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
 * 記事の最後の一覧を「関連する記事」と「ほかの記事」に分ける（AWS AI の splitRelatedArticles と同じ考え方）。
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
 * "2026-12-03" を「2026年12月3日」にする（new Date() を使わないのは、時刻の地域の設定で日付がずれないようにするため）。
 *
 * @param iso "2026-12-03" の形の日付
 * @returns 「2026年12月3日」の形の文字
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
