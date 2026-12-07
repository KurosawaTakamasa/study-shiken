/*
  ================================================================
  解説記事の一覧（題名・説明・公開日など）── AWS 認定 クラウドプラクティショナー（CLF-C02。AWS-9）
  ================================================================
  解説記事（/articles/<名前>）は、検索から来た人に「CLF-C02 はどんな試験か」「どう勉強するか」を説明し、
  このサイトの模擬試験や練習へ案内するためのページです。しくみは AWS AI のアプリ（apps/aif/src/lib/articles.ts）と同じです。

  記事の本文は、1記事につき1つのファイル（src/app/articles/<名前>/page.tsx）に書きます。
  ここには「記事の一覧に必要な情報」だけをまとめ、記事の一覧・sitemap.xml・トップ・記事のページの題名と構造化データから読みます。

  ■ 記事を足すときの手順
    1. 下の ARTICLES に1件足す（slug は URL に使う名前。英小文字とハイフン）
    2. src/app/articles/<slug>/page.tsx を作る（ほかの記事のファイルを手本にする）
    3. 試験の制度・数字・AWS のサービスのことは、AWS の公式のページで確かめたことだけを書き、
       src/lib/aws-sources.ts に URL と確認日を残して、記事の末尾に出典として載せる
    4. 説明（description）は 120 文字以内にする（articles.test.ts で確かめる）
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
   * 検索されそうな言葉（試験の名前・CLF-C02）を前に置き、付いたあとの幅が SEARCH_TITLE_MAX_WIDTH に収まるようにする（articles.test.ts で確かめる）。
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

/**
 * 記事の一覧（上から順に、記事の一覧のページに並ぶ。並びは「読む順」：試験の全体 → 出題範囲 → 合格点 → 勉強の進め方
 * → テーマ別の記事〈責任共有モデル（分野2）・料金とサポート（分野4）〉）
 */
export const ARTICLES: ArticleMeta[] = [
  {
    slug: "clf-overview",
    title: "AWS 認定 クラウドプラクティショナー（CLF-C02）とは？ 試験の形式・4つの分野・合格点・受け方",
    seoTitle: "AWS クラウドプラクティショナー（CLF-C02）とは",
    description:
      "AWS 認定 クラウドプラクティショナー（CLF-C02）は、65問・90分で、700点以上が合格の入門の認定です。試験の形式・4つの分野・合格の条件・受け方を、AWS の公式資料をもとにまとめました。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["cloud", "security"],
  },
  {
    slug: "clf-domains",
    title: "CLF-C02 の出題範囲：4つの分野と配点で問われること",
    seoTitle: "CLF-C02 の出題範囲：4つの分野と配点の要点",
    description:
      "AWS 認定 クラウドプラクティショナーの4つの分野（クラウドのコンセプト・セキュリティとコンプライアンス・クラウドテクノロジーとサービス・請求、料金、サポート）で問われることを、配点とあわせて整理します。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["cloud", "security"],
    relatedDomains: [1, 2, 3, 4],
  },
  {
    slug: "clf-passing-score",
    title: "CLF-C02 の合格点 700 の意味：スケールスコアと採点のしくみ",
    seoTitle: "CLF-C02 の合格点 700 の意味とスケールスコア",
    description:
      "AWS 認定 クラウドプラクティショナーは 1,000点中 700点以上で合格です。スケールスコア・分野ごとの足切りがない採点・採点されない15問のしくみと、練習での目標の立て方を説明します。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["cloud", "security"],
  },
  {
    slug: "clf-study-method",
    title: "AWS 認定 クラウドプラクティショナーの勉強の進め方：対象の人・範囲外のこと・演習の使い方",
    seoTitle: "AWS クラウドプラクティショナーの勉強法と進め方",
    description:
      "CLF-C02 の対象の人と、試験の範囲外の作業を試験ガイドで確かめ、分野別の練習・1問ずつ・模擬試験を組み合わせた勉強の進め方を提案します。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["cloud", "security"],
  },
  // ここから下はテーマ別の記事（1つの分野の大事な論点を深く説明する）
  {
    slug: "clf-shared-responsibility",
    title: "CLF の責任共有モデル：AWS とお客様の分担と、EC2・RDS・Lambda・S3 での違い",
    seoTitle: "CLF-C02 の責任共有モデル：サービスごとの違い",
    description:
      "AWS 認定 クラウドプラクティショナー（CLF-C02）の分野2で問われる責任共有モデルを、AWS の公式資料をもとに整理します。EC2・RDS・Lambda・S3 で分担がどう変わるかを表で比べます。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["security", "cloud"],
    relatedDomains: [2],
  },
  {
    slug: "clf-pricing-support",
    title: "CLF の料金とサポートプラン：オンデマンド・Savings Plans・スポットと、コスト管理の道具",
    seoTitle: "CLF-C02 の料金モデルとサポートプランの違い",
    description:
      "クラウドプラクティショナー（CLF-C02）の分野4で問われる料金の買い方、無料利用枠、料金見積りツール・Cost Explorer・Budgets の使い分け、今のサポートプランの違いを公式資料で整理します。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["cloud"],
    relatedDomains: [4],
  },
  {
    slug: "clf-cloudwatch-cloudtrail-config",
    title: "CLF の CloudWatch・CloudTrail・Config の違い：状態の監視・操作の記録・設定の記録",
    seoTitle: "CloudWatch・CloudTrail・Config の違い（CLF）",
    description:
      "名前の似た Amazon CloudWatch（状態の監視）・AWS CloudTrail（だれが何をしたか）・AWS Config（設定の変化と準拠）を、記録するものの違いで見分ける方法を、表と練習でまとめました。",
    published: "2026-12-07",
    updated: "2026-12-07",
    tags: ["security", "cloud"],
    relatedDomains: [2],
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
