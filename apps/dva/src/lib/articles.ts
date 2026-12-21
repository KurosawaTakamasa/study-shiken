/*
  ================================================================
  解説記事の一覧（題名・説明・公開日など）── AWS 認定 デベロッパー アソシエイト（2026-12-21 の DVA-5。SEO の対策）
  ================================================================
  解説記事（/articles/<名前>）は、検索から来た人に「DVA-C03 はどんな試験か」「どう勉強するか」を説明し、
  このサイトの模擬試験や練習へ案内するためのページです。しくみは SAA のアプリ（apps/saa/src/lib/articles.ts）と同じです。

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
   * 検索されそうな言葉（DVA・DVA-C03）を前に置き、付いたあとの幅が SEARCH_TITLE_MAX_WIDTH に収まるようにする（articles.test.ts で確かめる）。
   */
  seoTitle: string;
  /** 記事の説明（一覧と、検索結果の題名の下に出る。120文字まで） */
  description: string;
  /** 公開日（"2026-12-21" の形） */
  published: string;
  /** 最後に内容を変えた日（同じ形） */
  updated: string;
  /**
   * 記事が扱う分野（1〜4）。記事の最後の「関連する記事」を決めるのに使う。
   * 試験の全体の話（概要・版の違い・勉強法）は空にする（空どうしは、たがいに関連する記事にする）。
   */
  relatedDomains?: readonly number[];
  /**
   * 記事の話題（packages/roadmap の Tag）。記事の最後の「次のステップ」で、
   * 話題に合う練習の回と、範囲の重なるほかの試験を選ぶのに使う（packages/roadmap の recommendNext）。
   * 書かないときは、この試験の話題（roadmap の nodes.ts の tags）を使う。
   */
  tags?: readonly Tag[];
};

/** 説明（description）の長さの上限。検索結果では、長いと後ろが「…」で切れるため */
export const ARTICLE_DESCRIPTION_MAX_LENGTH = 120;

/** 記事の一覧（上から順に、記事の一覧のページに並ぶ。並びは「読む順」：試験の全体 → 出題範囲 → 版の違い → 勉強の進め方 → テーマ別の記事） */
export const ARTICLES: ArticleMeta[] = [
  {
    slug: "dva-overview",
    title: "AWS 認定 デベロッパー アソシエイト（DVA-C03）とは？ 試験の形式・4つの分野・合格点・受け方",
    seoTitle: "AWS DVA（DVA-C03）とは？試験の形式と合格点",
    description:
      "AWS 認定 デベロッパー アソシエイト（DVA-C03）は、65問・130分で、720点以上が合格の試験です。試験の形式・4つの分野と配点・合格の条件・受け方を、AWS の公式資料をもとにまとめました。",
    published: "2026-12-21",
    updated: "2026-12-21",
    tags: ["cloud", "programming", "security"],
  },
  {
    slug: "dva-domains",
    title: "DVA-C03 の出題範囲：4つの分野（開発・セキュリティ・デプロイ・トラブルシューティング）で問われること",
    seoTitle: "DVA-C03 の出題範囲：4つの分野で問われること",
    description:
      "DVA-C03 の4つの分野（開発 30%・セキュリティ 26%・テストとデプロイ 22%・トラブルシューティングと最適化 22%）のタスクと、範囲に入るサービスを、AWS の試験ガイドをもとに表でまとめました。",
    published: "2026-12-21",
    updated: "2026-12-21",
    tags: ["cloud", "programming", "security"],
    relatedDomains: [1, 2, 3, 4],
  },
  {
    slug: "dva-c02-c03",
    title: "DVA-C02 と DVA-C03 の違い：配点の変化と、新しく入った AI を使った開発の範囲",
    seoTitle: "DVA-C02 と DVA-C03 の違い：配点と新しい範囲",
    description:
      "2026年12月から DVA-C03 に変わりました。配点（32・26・24・18% → 30・26・22・22%）の変化と、AI を使った開発や AI のサービスの安全な使い方など新しく入った範囲を、AWS の資料をもとにまとめました。",
    published: "2026-12-21",
    updated: "2026-12-21",
    tags: ["cloud", "ai", "programming"],
  },
  {
    slug: "dva-study-method",
    title: "AWS DVA の勉強の進め方：コード・設定・ログを読む問題への慣れ方と、練習から模擬試験への順番",
    seoTitle: "AWS DVA の勉強法：コードとログを読む練習",
    description:
      "DVA-C03 は、コードや設定、エラーのログを読んで答える問題が多い試験です。手を動かす学び方と、分野別の練習・1問ずつ・模擬試験を使う勉強の進め方を提案します。",
    published: "2026-12-21",
    updated: "2026-12-21",
    tags: ["cloud", "programming"],
  },
  {
    slug: "dva-lambda",
    title: "DVA の Lambda の要点：呼び出しの種類（同期・非同期）・同時実行・バージョンとエイリアス・環境変数",
    seoTitle: "DVA の Lambda の要点：呼び出しと同時実行",
    description:
      "Lambda の同期呼び出しと非同期呼び出しの違い、失敗したときの再試行と送り先、同時実行の上限と予約・プロビジョニング、バージョンとエイリアスを、AWS の公式ドキュメントをもとに表でまとめました。",
    published: "2026-12-21",
    updated: "2026-12-21",
    tags: ["cloud", "programming"],
    relatedDomains: [1, 4],
  },
  {
    slug: "dva-dynamodb",
    title: "DVA の DynamoDB の要点：パーティションキーとソートキー・GSI と LSI・読み込みの整合性・キャパシティ",
    seoTitle: "DVA の DynamoDB の要点：キーとインデックス",
    description:
      "DynamoDB のパーティションキー・ソートキーの決め方、GSI と LSI の違い、結果整合性と強い整合性の読み込み、オンデマンドとプロビジョンドのキャパシティを、AWS の公式ドキュメントをもとに表でまとめました。",
    published: "2026-12-21",
    updated: "2026-12-21",
    tags: ["database", "cloud"],
    relatedDomains: [1, 4],
  },
  {
    slug: "dva-deployment",
    title: "DVA のデプロイの方式：CodeDeploy のインプレースとブルー/グリーン、Lambda のカナリアと線形、Elastic Beanstalk",
    seoTitle: "DVA のデプロイの方式：カナリア・線形・B/G",
    description:
      "CodeDeploy のインプレースとブルー/グリーン、Lambda のトラフィックの移し方（カナリア・線形・一度に全部）、Elastic Beanstalk のデプロイのポリシーの違いを、AWS の公式ドキュメントをもとにまとめました。",
    published: "2026-12-21",
    updated: "2026-12-21",
    tags: ["cloud", "programming"],
    relatedDomains: [3],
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
 * 記事の最後の一覧を「関連する記事」と「ほかの記事」に分ける（SAA の splitRelatedArticles と同じ考え方）。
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
 * "2026-12-21" を「2026年12月21日」にする（new Date() を使わないのは、時刻の地域の設定で日付がずれないようにするため）。
 *
 * @param iso "2026-12-21" の形の日付
 * @returns 「2026年12月21日」の形の文字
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
