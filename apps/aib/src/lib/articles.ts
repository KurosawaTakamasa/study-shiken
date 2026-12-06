/*
  ================================================================
  解説記事の一覧（題名・説明・公開日など）── AWS 認定 AI Business Strategist（AIB-C01）
  ================================================================
  解説記事（/articles/<名前>）は、検索から来た人に「AIB-C01 はどんな試験か」「どう勉強するか」を説明し、
  このサイトの模擬試験や練習へ案内するためのページです。しくみは CLF・SAA のアプリ（apps/clf/src/lib/articles.ts）と同じです。

  ■ 2026-12-03 の時点
    サイトを先に公開するため、最初は「試験の概要」の1本だけを置き、同じ日に、記事の担当が下書き
    （docs/research/aws-aib/articles/<名前>.md）から6本（出題範囲・合格点とベータ・勉強のしかた・AIF との違い・
    責任ある AI・価値の測り方）を足しました。下書きは「公式のページで確かめたこと」の記録として残しています。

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
   * 検索されそうな言葉（試験の名前・AIB-C01）を前に置き、付いたあとの幅が SEARCH_TITLE_MAX_WIDTH に収まるようにする（articles.test.ts で確かめる）。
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
 * 記事の一覧（上から順に、記事の一覧のページに並ぶ。並びは「読む順」：試験の全体 → 出題範囲 → 合格点 → 勉強の進め方 → テーマ別）。
 */
export const ARTICLES: ArticleMeta[] = [
  {
    slug: "aib-overview",
    title: "AWS 認定 AI Business Strategist（AIB-C01）とは？ 対象の人・試験の形式・4つの分野・合格点",
    seoTitle: "AWS AI Business Strategist（AIB-C01）とは",
    description:
      "AWS 認定 AI Business Strategist（AIB-C01）は、AI の戦略・価値・ガバナンスをビジネスの立場で判断する力を問う認定です。ベータ試験の形式・4つの分野・合格点を公式資料でまとめました。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["ai", "business"],
  },
  // ---- ここから下の6本は 2026-12-03 に足した（下書き：docs/research/aws-aib/articles/<slug>.md）----
  {
    slug: "aib-domains",
    title: "AI Business Strategist（AIB-C01）の出題範囲：4つの分野と配点で問われること",
    seoTitle: "AI Business Strategist の出題範囲：4分野と配点",
    description:
      "AWS 認定 AI Business Strategist（AIB-C01）の4つの分野（AI の基礎・AI 戦略と価値・ガバナンスと責任ある AI・準備とトランスフォーメーション）で問われることを、配点とあわせて整理します。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["ai", "business"],
    relatedDomains: [1, 2, 3, 4],
  },
  {
    slug: "aib-passing-score",
    title: "AI Business Strategist の合格点 700 と難易度：ベータ試験と標準版の違い・受験料",
    seoTitle: "AI Business Strategist の合格点・難易度・受験料",
    description:
      "AWS 認定 AI Business Strategist（AIB-C01）は 700 点以上で合格です。採点のしくみ、ベータ試験（85問・170分・50 USD）と標準版の違い、受験料・言語・有効期間を公式の情報でまとめました。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["ai", "business"],
  },
  {
    slug: "aib-study-method",
    title: "AI Business Strategist（AIB-C01）の勉強方法：おすすめの順番と公式の教材",
    seoTitle: "AI Business Strategist の勉強方法とおすすめの順番",
    description:
      "AWS 認定 AI Business Strategist（AIB-C01）の勉強方法を、おすすめの順番・公式の教材（試験ガイド・Skill Builder）・場面の問題の解き方のコツ・このサイトの使い方に分けて説明します。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["ai", "business"],
  },
  {
    slug: "aib-vs-aif",
    title: "AI Business Strategist と AI プラクティショナーの違い：どちらから受けるか",
    // 「AI Business Strategist と AI プラクティショナーの違い」は検索結果の幅をこえるので、試験コードで短くした
    seoTitle: "AIB-C01 と AI プラクティショナー（AIF-C01）の違い",
    description:
      "AWS 認定 AI Business Strategist（AIB-C01）と AI プラクティショナー（AIF-C01）の違いを、問われる力・分野・問題数・受験料で比べます。どちらから受けるとよいかの考え方もまとめました。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["ai", "business"],
  },
  {
    slug: "aib-responsible-ai",
    title: "AI Business Strategist の責任ある AI：8つの観点とガバナンスの判断の型",
    seoTitle: "AI Business Strategist の責任ある AI とガバナンス",
    description:
      "AWS 認定 AI Business Strategist（AIB-C01）の分野3で問われる、責任ある AI の観点（AWS が示す8つ）、ガバナンスの体制、リスクの分類、人の監督の考え方を、試験で使える判断の型としてまとめます。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["ai", "business"],
    relatedDomains: [3],
  },
  {
    slug: "aib-roi-kpi",
    title: "AI Business Strategist の AI の価値の測り方：KPI・ベースライン・ROI・コスト",
    seoTitle: "AI Business Strategist の KPI と ROI：価値の測り方",
    description:
      "AWS 認定 AI Business Strategist（AIB-C01）の分野2で問われる、AI の価値の測り方を整理します。KPI・ベースライン・ROI・先行指標と、コストの道具の使い分けまで。",
    published: "2026-12-03",
    updated: "2026-12-03",
    tags: ["business", "ai"],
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
