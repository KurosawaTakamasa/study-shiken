/*
  ================================================================
  解説記事の一覧（題名・説明・公開日など）── G検定（JDLA Deep Learning for GENERAL）
  ================================================================
  解説記事（/articles/<名前>）は、検索から来た人に「G検定はどんな試験か」「どう勉強するか」を説明し、
  このサイトの模擬試験や練習へ案内するためのページです。しくみは AIB のアプリ（apps/aib/src/lib/articles.ts）と同じです。

  ■ 2026-12-13（GK-5。開発者の指示「記事を作成して下さい」）
    docs/spec/21-g-kentei.md 5章の GK-5 の行にある6本（試験の概要・10分野の中身・勉強のしかた・数理と統計の計算・
    法律と倫理・AWS 認定 AI プラクティショナーとの違い）を書きました。
    公開（GK-6）までは、サイト全体が noindex（src/lib/site.ts の indexable が false）なので、記事も検索には出ません。

  記事の本文は、1記事につき1つのファイル（src/app/articles/<名前>/page.tsx）に書きます。
  ここには「記事の一覧に必要な情報」だけをまとめ、記事の一覧・sitemap.xml・トップ・記事のページの題名と構造化データから読みます。

  ■ 記事を足すときの手順
    1. 下の ARTICLES に1件足す（slug は URL に使う名前。英小文字とハイフン）
    2. src/app/articles/<slug>/page.tsx を作る（ほかの記事のファイルを手本にする）
    3. 試験の制度・数字は JDLA の公式のページ、法律は e-Gov の条文、ガイドラインは作った省庁の資料で確かめたことだけを書き、
       src/lib/sources.ts に URL と確認日を残して、記事の末尾に出典として載せる
    4. 説明（description）は 120 文字以内にする（articles.test.ts で確かめる）
    5. 問題プール（content/questions/）の問題の正解・解説は、記事に書かない（記事はだれでも読めるので、
       解く前に正解が見えてしまう。CLAUDE.md の「絶対に守るルール」1）。公式の例題・過去の試験の問題文も載せない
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
   * 検索されそうな言葉（G検定）を前に置き、付いたあとの幅が SEARCH_TITLE_MAX_WIDTH に収まるようにする（articles.test.ts で確かめる）。
   */
  seoTitle: string;
  /** 記事の説明（一覧と、検索結果の題名の下に出る。120文字まで） */
  description: string;
  /** 公開日（"2026-12-13" の形） */
  published: string;
  /** 最後に内容を変えた日（同じ形） */
  updated: string;
  /**
   * 記事が扱う分野（シラバスの大項目 1〜10）。記事の最後の「関連する記事」を決めるのに使う。
   * 試験の全体の話（概要・勉強のしかた・ほかの試験との違い）は空にする（空どうしは、たがいに関連する記事にする）。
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

/** 分野（relatedDomains）の数。シラバスの大項目の数（packages/cert-core/src/exam-spec.ts の GK の分野と同じ） */
export const DOMAIN_COUNT = 10;

/**
 * 記事の一覧（上から順に、記事の一覧のページに並ぶ。並びは「読む順」：試験の全体 → 出題範囲 → 勉強の進め方 → テーマ別 → ほかの試験との比べ）。
 */
export const ARTICLES: ArticleMeta[] = [
  {
    slug: "gk-overview",
    title: "G検定とは？ 試験の形式・問題数・受験料・2027年の日程・合格の発表",
    seoTitle: "G検定とは：試験の形式・受験料・日程",
    description:
      "G検定（JDLA Deep Learning for GENERAL）の試験の形式（オンライン100分・145問程度）、受験料と割引、2027年の日程と申込の締め切り、合否の発表の時期を、JDLA の公式の情報でまとめました。",
    published: "2026-12-13",
    updated: "2026-12-13",
    tags: ["ai", "data"],
  },
  {
    slug: "gk-syllabus",
    title: "G検定の出題範囲：シラバスの10分野と中項目・キーワードの例",
    seoTitle: "G検定の出題範囲：シラバスの10分野",
    description:
      "G検定のシラバス（G2024#6～、第1.4版）の10の大項目と中項目を、キーワードの例とあわせて一覧にしました。技術の8分野と、法律・倫理の2分野で何を学ぶかが分かります。",
    published: "2026-12-13",
    updated: "2026-12-13",
    tags: ["ai", "data"],
    relatedDomains: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  },
  {
    slug: "gk-study-method",
    title: "G検定の勉強のしかた：シラバスから始める順番と、模擬試験・分野別の練習の使い方",
    seoTitle: "G検定の勉強方法とおすすめの順番",
    description:
      "G検定の勉強のしかたを、シラバスの読み方・分野ごとの進め方・145問を100分で解く時間の使い方・このサイトの分野別の練習と模擬試験の使い方に分けて説明します。",
    published: "2026-12-13",
    updated: "2026-12-13",
    tags: ["ai", "data"],
  },
  {
    slug: "gk-math",
    title: "G検定の数理・統計のまとめ：評価指標・確率・期待値・分散・距離の計算",
    seoTitle: "G検定の数理・統計：計算のまとめ",
    description:
      "G検定の分野8（AIに必要な数理・統計知識）と分野3の評価指標で使う計算を、式と小さな計算の例でまとめました。正解率・適合率・再現率・F値、期待値・分散・条件付き確率・距離など。",
    published: "2026-12-13",
    updated: "2026-12-13",
    tags: ["ai", "data"],
    relatedDomains: [3, 8],
  },
  {
    slug: "gk-law-ethics",
    title: "G検定の法律と倫理のまとめ：個人情報保護法・著作権法 第30条の4・特許法・不正競争防止法・AI事業者ガイドライン",
    seoTitle: "G検定の法律と倫理：条文とガイドライン",
    description:
      "G検定の分野9・10で問われる法律と倫理を、e-Gov の今の条文と省庁の資料でまとめました。個人情報保護法・著作権法 第30条の4・特許法・不正競争防止法・AI事業者ガイドラインなど。",
    published: "2026-12-13",
    updated: "2026-12-13",
    tags: ["ai", "business"],
    relatedDomains: [9, 10],
  },
  {
    slug: "gk-vs-aif",
    title: "G検定と AWS 認定 AI プラクティショナー（AIF-C01）の違い：問われる力・形式・どちらから受けるか",
    seoTitle: "G検定と AWS AI プラクティショナーの違い",
    description:
      "G検定と AWS 認定 AI プラクティショナー（AIF-C01）を、問われる力・出題範囲・問題数と時間・受験料で比べます。どちらから受けるかの考え方と、このサイトの練習の場所もまとめました。",
    published: "2026-12-13",
    updated: "2026-12-13",
    tags: ["ai", "cloud"],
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
 * 記事の最後の一覧を「関連する記事」と「ほかの記事」に分ける（AIB のアプリの splitRelatedArticles と同じ考え方）。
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
 * "2026-12-13" を「2026年12月13日」にする（new Date() を使わないのは、時刻の地域の設定で日付がずれないようにするため）。
 *
 * @param iso "2026-12-13" の形の日付
 * @returns 「2026年12月13日」の形の文字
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
