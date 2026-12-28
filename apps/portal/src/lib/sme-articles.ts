/*
  診断士の試験対策記事の一覧（/sme/articles/<slug>）。

  題名・説明・分類をここにまとめ、記事のページ・一覧・トップ・sitemap.xml・構造化データが同じ配列を読みます。
  記事を1本ずつ別の URL に分けているのは、検索エンジンがページごとに「何について書いたページか」を判断するためです
  （2026-12-26 までは3本を1つのページに並べていたので、検索結果の入口が1つしかなかった）。
  本文は src/app/sme/articles/[slug]/bodies.tsx にあります。
*/

import { TOPIC_ARTICLES } from "../app/sme/articles/[slug]/topics";

/** 記事1本の情報 */
export type SmeArticle = {
  /** URL の最後の部分 */
  slug: string;
  /** 検索結果の題名（後ろに「｜スタディしけん」が付くので、24字まで） */
  title: string;
  /** ページの見出し（h1） */
  heading: string;
  /** 検索結果の説明（120字まで） */
  description: string;
  /** 一覧に出す分類 */
  kind: string;
  /** 科目の id（論点の記事だけ。科目のページからのリンクに使う） */
  subject?: string;
  /** 公開日（"YYYY-MM-DD"。書かなければ SME_ARTICLES_DATE） */
  date?: string;
};

/** 公開日・更新日（date を書いていない記事。この日に1本ずつのページにした） */
export const SME_ARTICLES_DATE = "2026-12-26";

/** 記事（一覧に出す順。はじめての人が読む順にしている） */
export const SME_ARTICLES: readonly SmeArticle[] = [
  {
    slug: "overview",
    title: "中小企業診断士 1次試験とは？科目と日程",
    heading: "中小企業診断士の1次試験とは？ 7科目・試験時間・受験料",
    description:
      "中小企業診断士の第1次試験を、公式の試験案内をもとに説明します。7科目の試験時間と配点、2026年度の日程、受験料17,200円、受験資格、2次試験までの流れをまとめました。",
    kind: "試験の概要",
  },
  {
    slug: "kamoku-goukaku",
    title: "中小企業診断士 1次試験の科目合格と免除",
    heading: "中小企業診断士の合格基準・科目合格・科目免除のしくみ",
    description:
      "中小企業診断士1次試験の合格基準（総点数の60%以上・40%未満なし）と、科目合格が使える期間、応用情報や税理士などの資格による科目免除を整理。免除を使うかどうかの考え方も説明します。",
    kind: "合格の条件",
  },
  {
    slug: "goukakuritsu",
    title: "中小企業診断士 1次試験の合格率と科目別難易度",
    heading: "中小企業診断士1次試験の合格率と、科目別の難しさ",
    description:
      "中小企業診断士1次試験の合格率は、2026年度が23.0%。協会の統計資料をもとに、5年分の合格率と、3年分の科目合格者の割合を表にしました。年によって難しい科目が入れ替わることが分かります。",
    kind: "データ",
  },
  {
    slug: "shutsudai-keikou",
    title: "中小企業診断士 1次試験の出題傾向20年分",
    heading: "中小企業診断士1次試験の出題傾向。過去問20年分を分野別に集計",
    description:
      "中小企業診断士1次試験の過去問4,738問を、7科目の分野ごとに数えました。科目別によく出る分野の上位と、2022年度以降に割合が増えた分野が分かり、勉強する順番を決める材料になります。",
    kind: "データ",
  },
  {
    slug: "first-week",
    title: "中小企業診断士の勉強は何から？最初の1週間",
    heading: "7科目はどれから始める？ 最初の1週間の使い方",
    description:
      "中小企業診断士の7科目を、1日1科目・5問ずつ試す1週間の学習例です。科目ごとの取りかかり方と、2週目に時間をかける科目の決め方を説明します。",
    kind: "学習計画",
  },
  {
    slug: "kakomon",
    title: "中小企業診断士の過去問の使い方と復習手順",
    heading: "過去問の使い方。答えを覚えた後に何を復習するか",
    description:
      "中小企業診断士1次試験の過去問を、答えの暗記で終わらせない復習の手順です。手に入る場所、採点前に残すメモ、間違いの原因の書き方、古い年度の扱いを具体例で説明します。",
    kind: "過去問の使い方",
  },
  {
    slug: "ansoff",
    title: "市場開拓と製品開発の違いを例題で理解する",
    heading: "企業経営理論の例題。「市場開拓」と「製品開発」を見分ける",
    description:
      "アンゾフの成長マトリクスの4つの戦略（市場浸透・市場開拓・製品開発・多角化）を、コーヒー豆の会社の例題で見分けます。企業経営理論の選択肢を読むときの着目点が分かります。",
    kind: "例題と解説",
    subject: "keiei",
  },
  // 科目ごとの論点の記事（題名も本文も topics/ のファイルにある）
  ...TOPIC_ARTICLES,
];

/**
 * 名前から記事を探す。
 *
 * @param slug URL の最後の部分
 * @returns 記事。なければ undefined
 */
export function getSmeArticle(slug: string): SmeArticle | undefined {
  return SME_ARTICLES.find((a) => a.slug === slug);
}
