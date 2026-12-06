/*
  ================================================================
  解説記事の一覧（題名・説明・公開日など）── AWS AI プラクティショナー（2026-11-29 の SEO の対策 C）
  ================================================================
  解説記事（/articles/<名前>）は、検索から来た人に「AIF-C01 はどんな試験か」「どう勉強するか」を説明し、
  このサイトの模擬試験や練習へ案内するためのページです。しくみは基本情報のアプリ（apps/fe/src/lib/articles.ts）と同じです。

  記事の本文は、1記事につき1つのファイル（src/app/articles/<名前>/page.tsx）に書きます。
  ここには「記事の一覧に必要な情報」だけをまとめ、記事の一覧・sitemap.xml・記事のページの題名と構造化データから読みます。

  ■ 記事を足すときの手順
    1. 下の ARTICLES に1件足す（slug は URL に使う名前。英小文字とハイフン）
    2. src/app/articles/<slug>/page.tsx を作る（ほかの記事のファイルを手本にする）
    3. 試験の制度・数字・AWS のサービスのことは、AWS の公式のページで確かめたことだけを書き、記事の末尾に出典と確認日を載せる
    4. 説明（description）は 120 文字以内にする（articles.test.ts で確かめる）
    5. 問題プール（content/questions/）の問題の正解・解説は、記事に書かない（だれでも読めるので、解く前に正解が見えてしまう。
       CLAUDE.md の「絶対に守るルール」1）
*/

import type { Tag } from "@study-shiken/roadmap/topics";
import type { Metadata } from "next";

import { pageMetadata } from "./seo";

/** 記事1本分の情報 */
export type ArticleMeta = {
  /** URL に使う名前（/articles/<slug>） */
  slug: string;
  /** 記事の題名（ページの見出し h1・記事の一覧・SNS のカードの題名・構造化データの headline に使う） */
  title: string;
  /**
   * 検索結果に出す短い題名（<title>。後ろに「｜スタディしけん」が付く。2026-11-29 の SEO の点検で足した）。
   * title は内容が分かるよう長めにしているので、そのままだと検索結果で後ろが「…」で切れる。
   * 検索されそうな言葉を前に置き、付いたあとの幅が SEARCH_TITLE_MAX_WIDTH（src/lib/seo.ts）に収まるようにする（articles.test.ts で確かめる）。
   */
  seoTitle: string;
  /** 記事の説明（一覧と、検索結果の題名の下に出る。120文字まで） */
  description: string;
  /** 公開日（"2026-11-29" の形） */
  published: string;
  /** 最後に内容を変えた日（同じ形） */
  updated: string;
  /**
   * 記事が扱う分野（1〜5）。記事の最後の「関連する記事」を決めるのに使う。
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

/** 記事の一覧（上から順に、記事の一覧のページに並ぶ。並びは「読む順」） */
export const ARTICLES: ArticleMeta[] = [
  // 並びは「読む順」：試験の全体 → 出題範囲 → 合格点 → 勉強の進め方
  {
    slug: "aif-overview",
    title: "AWS 認定 AI プラクティショナー（AIF-C01）とは？ 試験の形式・出題範囲・合格点",
    seoTitle: "AWS AI プラクティショナーとは？試験の形式と合格点",
    description:
      "AWS 認定 AI プラクティショナー（AIF-C01）は、65問・90分で、700点以上が合格の入門の認定です。試験の形式・5つの分野・合格の条件・受け方を、AWS の公式資料をもとにまとめました。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["ai", "cloud", "security"],
  },
  {
    slug: "aif-domains",
    title: "AIF-C01 の出題範囲：5つの分野で問われること",
    seoTitle: "AIF-C01 の出題範囲：5つの分野で問われること",
    description:
      "AWS 認定 AI プラクティショナーの5つの分野（AI と ML の基礎・GenAI の基礎・基盤モデルの応用・責任ある AI・セキュリティとガバナンス）の課題と、学ぶときの要点をまとめました。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["ai", "cloud", "security"],
    relatedDomains: [1, 2, 3, 4, 5],
  },
  {
    slug: "aif-passing-score",
    title: "AIF-C01 の合格点 700 の意味：スケールスコアと採点のしくみ",
    seoTitle: "AIF-C01 の合格点 700 の意味とスケールスコア",
    description:
      "AWS 認定 AI プラクティショナーは 1,000点中 700点以上で合格です。スケールスコア・分野ごとの足切りがない採点・採点されない15問のしくみと、練習での目標の立て方を説明します。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["ai", "cloud", "security"],
  },
  {
    slug: "aif-study-method",
    title: "AWS 認定 AI プラクティショナーの勉強の進め方：前提の知識と範囲外のこと",
    seoTitle: "AWS AI プラクティショナーの勉強法と前提知識",
    description:
      "AIF-C01 の対象者と前提の知識、勉強しなくてよい範囲外の作業を試験ガイドで確かめ、分野別の練習から模擬試験へ進む勉強の進め方を提案します。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["ai", "cloud", "security"],
  },
  // 2026-11-29 に足した、分野ごとの記事（分野の順）
  {
    slug: "aif-ai-services",
    title: "AWS の AI サービスの使い分け：Comprehend・Rekognition・Textract・Transcribe・Polly・Lex など（AIF-C01）",
    seoTitle: "AWS の AI サービスの使い分け早見表（AIF-C01）",
    description:
      "AIF-C01 で問われる AWS の AI サービス（Comprehend・Rekognition・Textract・Transcribe・Translate・Polly・Lex など）の役割を、入力と出力の早見表で整理します。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["ai", "cloud"],
    relatedDomains: [1],
  },
  {
    slug: "aif-ml-lifecycle",
    title: "機械学習の開発の流れと学習・推論の種類：教師あり・教師なし・強化学習、リアルタイムとバッチ（AIF-C01 分野1）",
    seoTitle: "機械学習の開発の流れと学習・推論の種類（AIF-C01）",
    description:
      "機械学習の開発の流れ（データの準備・学習・評価・デプロイ・監視）と、教師あり・教師なし・強化学習の違い、リアルタイム・バッチなど4つの推論の種類を、AIF-C01 の分野1に沿って表でまとめました。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["ai"],
    relatedDomains: [1],
  },
  {
    slug: "aif-model-metrics",
    title: "AIF-C01 のモデルの評価指標：正解率・適合率・再現率・F1・AUC と ROUGE・BLEU・BERTScore",
    seoTitle: "AIF-C01 の評価指標：適合率・再現率・F1・ROUGE",
    description:
      "正解率・適合率・再現率・F1・AUC、回帰の MAE・RMSE、生成 AI の ROUGE・BLEU・BERTScore、人による評価と LLM-as-a-judge の意味と使い分けを、AIF-C01 の出題範囲に沿ってまとめました。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["ai", "data"],
    relatedDomains: [1,  3],
  },
  {
    slug: "aif-bedrock",
    title: "Amazon Bedrock とは？ 基盤モデルの選び方・ナレッジベース・エージェント・ガードレール・料金【AIF-C01】",
    seoTitle: "Amazon Bedrock とは？機能と料金の要点（AIF-C01）",
    description:
      "Amazon Bedrock の基本を、AWS 認定 AI プラクティショナー（AIF-C01）向けにまとめました。基盤モデルの選び方、ナレッジベース（RAG）、エージェント、ガードレール、料金の考え方を表で説明します。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["ai", "cloud"],
    relatedDomains: [2,  3],
  },
  {
    slug: "aif-rag",
    title: "RAG（検索拡張生成）とは？ しくみとファインチューニング・継続的な事前トレーニングとの違い",
    seoTitle: "RAG（検索拡張生成）とは？しくみと使い分け",
    description:
      "RAG（検索拡張生成）のしくみを、埋め込み・ベクトルデータベース・検索・生成の順に図で説明し、ファインチューニング・継続的な事前トレーニングとの使い分けを AWS の公式資料をもとにまとめました。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["ai", "cloud"],
    relatedDomains: [3],
  },
  {
    slug: "aif-prompt-engineering",
    title: "プロンプトエンジニアリングとは？ ゼロショット・フューショット・思考の連鎖と温度（Temperature）｜AIF-C01",
    seoTitle: "プロンプトエンジニアリングとは？手法と温度の要点",
    description:
      "AIF-C01 の分野3で問われるプロンプトエンジニアリングを、ゼロショット・フューショット・思考の連鎖・プロンプトテンプレート、temperature などの推論パラメータ、インジェクションとジェイルブレイクの順にまとめました。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["ai"],
    relatedDomains: [3],
  },
  {
    slug: "aif-responsible-ai",
    title: "責任ある AI とは？ AIF-C01 分野4のバイアス・説明可能性・ハルシネーションと AWS のしくみ",
    seoTitle: "責任ある AI とは？バイアスと説明可能性【AIF-C01】",
    description:
      "AIF-C01 の分野4「責任ある AI」の要点。公平性・バイアス・説明可能性・ハルシネーションの考え方と、Bedrock のガードレール・SageMaker Clarify・Amazon A2I・モデルカードの使い分けを表で説明します。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["ai"],
    relatedDomains: [4],
  },
  {
    slug: "aif-security-governance",
    title: "AIF-C01 分野5：AI のセキュリティとガバナンス（責任共有モデル・IAM・暗号化・Macie・Config・CloudTrail）",
    seoTitle: "AIF-C01 分野5：AI のセキュリティとガバナンス",
    description:
      "AIF-C01 の分野5で問われる、責任共有モデル・IAM・暗号化・PrivateLink・Amazon Macie・AWS Config・CloudTrail など、AI システムを守り管理するしくみとサービスをまとめました。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["security", "ai"],
    relatedDomains: [5],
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
 * 記事の最後の一覧を「関連する記事」と「ほかの記事」に分ける（基本情報のアプリの splitRelatedArticles と同じ考え方）。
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
 * 回のページ（/sets/<ID>）の下に出す「関連する解説記事」を選ぶ（2026-11-29 の SEO の点検で足した）。
 * 問題を解いた人が、その分野の解説を読みに行けるようにするためと、記事と回のページをたがいにリンクでつなぐためです
 * （検索エンジンは、リンクをたどってページどうしの関係を知る）。
 *
 * @param domain 分野別の練習ならその分野（1〜5）。模擬試験（全分野から出る）は undefined
 * @returns 分野の練習 … その分野を扱う記事。模擬試験 … 試験の全体の話の記事（概要・合格点・勉強法）。どちらも ARTICLES の順
 */
export function articlesForSet(domain: number | undefined): ArticleMeta[] {
  if (domain === undefined) return ARTICLES.filter((a) => (a.relatedDomains ?? []).length === 0);
  return ARTICLES.filter((a) => (a.relatedDomains ?? []).includes(domain));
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
 * 記事のページの metadata（題名・説明・正規の URL・SNS のカード）を作る。
 * 作り方はほかのページと同じ src/lib/seo.ts の pageMetadata（Next.js の metadata は「浅い合成」なので、SNS のカードも1ページ分をまとめて作る）。
 * 検索結果の題名は短い seoTitle、SNS のカードの題名は、内容がよく分かる長い title にする（SNS のカードは2行まで出せるため）。
 *
 * @param slug 記事の名前
 * @returns Next.js の metadata
 */
export function articleMetadata(slug: string): Metadata {
  const a = getArticle(slug);
  return pageMetadata({
    title: a.seoTitle,
    socialTitle: a.title,
    description: a.description,
    path: `/articles/${a.slug}`,
    type: "article",
    published: a.published,
    modified: a.updated,
  });
}
