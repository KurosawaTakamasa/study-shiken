/*
  ================================================================
  解説記事の一覧（題名・説明・公開日など）── 高校生物 演習（2026-11-29 開発者の依頼「SEO対策も万全に」）
  ================================================================
  解説記事（/articles/<名前>）は、検索から来た人に「共通テストの生物基礎はどんな試験か」「どう勉強するか」を説明し、
  このサイトの用語・章別の練習・模擬試験へ案内するためのページです。しくみは AWS AI のアプリ（apps/aif/src/lib/articles.ts）と同じです。

  記事の本文は、1記事につき1つのファイル（src/app/articles/<名前>/page.tsx）に書きます。
  ここには「記事の一覧に必要な情報」だけをまとめ、記事の一覧・sitemap.xml・記事のページの題名と構造化データから読みます。

  ■ 記事を足すときの手順
    1. 下の ARTICLES に1件足す（slug は URL に使う名前。英小文字とハイフン）
    2. src/app/articles/<slug>/page.tsx を作る（ほかの記事のファイルを手本にする）
    3. 試験の制度・数字は大学入試センターの公式の資料で、生物の内容は授業資料の正本で確かめたことだけを書き、
       記事の末尾に出典と確認日を載せる（docs/spec/11-biology.md の「材料は授業資料の正本だけ」の決まり）
    4. 説明（description）は 120 文字以内にする（articles.test.ts で確かめる）
    5. 問題（content/questions/）の正解・解説は、記事に書かない（だれでも読めるので、解く前に正解が見えてしまう。
       CLAUDE.md の「絶対に守るルール」1）。共通テストの過去問の文・図も写さない（11-biology.md 2-3）
*/

import type { Tag } from "@study-shiken/roadmap/topics";
import type { Metadata } from "next";

import { SITE_NAME } from "./brand";

/** 記事1本分の情報 */
export type ArticleMeta = {
  /** URL に使う名前（/articles/<slug>） */
  slug: string;
  /** 記事の題名（ページの見出し h1 と、検索結果の題名に使う） */
  title: string;
  /**
   * 検索結果とSNS のカードに出す、短い題名（2026-11-29 の SEO の点検で足した）。
   * 検索結果の題名は全角で約30字をこえると後ろが切れるので、見出し（title）が長い記事は、
   * 検索される言葉を前に残した短い題名をここに書く（後ろに「｜高校生物 演習」が付く）。書かないときは title を使う。
   * 中身は見出しと同じことを言う文にする（検索結果とページの見出しが違う話に見えないように）。
   */
  seoTitle?: string;
  /** 記事の説明（一覧と、検索結果の題名の下に出る。120文字まで） */
  description: string;
  /** 公開日（"2026-11-29" の形） */
  published: string;
  /** 最後に内容を変えた日（同じ形） */
  updated: string;
  /**
   * 記事が扱う分野（1〜6 ＝ 授業資料の第1〜6章）。記事の最後の「関連する記事」を決めるのに使う。
   * 試験の全体の話（概要・勉強法など）は空にする（空どうしは、たがいに関連する記事にする）。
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
  // 並びは「読む順」：試験の全体 → 第1章の要点 → グラフ・実験 → 用語の覚え方 → 勉強の進め方
  {
    slug: "kyotsu-kiso-overview",
    title: "共通テスト「生物基礎」とは？ 試験時間・配点・出題の形と分野",
    seoTitle: "共通テスト「生物基礎」とは？試験時間・配点・出題の形",
    description:
      "共通テストの「生物基礎」は、理科の基礎の4つから2つを選んで60分・各50点で解きます。大学入試センターの実施要項で確かめた事実と、これまでの出題の形（3大問・A・B）をまとめました。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["biology"],
  },
  {
    slug: "kiso-ch1-points",
    title: "生物基礎 第1章「生物の特徴」の要点：細胞・代謝とATP・酵素・光合成と呼吸",
    seoTitle: "生物基礎 第1章の要点：細胞・ATP・酵素・光合成",
    description:
      "生物基礎の第1章「生物の特徴」の要点を、生物の共通性、原核細胞と真核細胞、細胞小器官、代謝とATP、酵素、光合成と呼吸の順にまとめました。まちがえやすい点つき。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["biology"],
    relatedDomains: [1],
  },
  {
    slug: "graph-experiment-reading",
    title: "生物基礎のグラフ・実験の問題の読み取り方：軸・対照実験・条件の比べ方",
    seoTitle: "生物基礎のグラフ・実験問題の読み取り方",
    description:
      "共通テストの生物基礎で出るグラフや実験の問題を読むときの考え方。軸と単位の確かめ方、対照実験、変える条件は1つ、の3つを、授業資料の例と架空の例で説明します。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["biology"],
    relatedDomains: [1, 3, 5, 6],
  },
  {
    slug: "kiso-word-memorize",
    title: "生物基礎の用語の覚え方：カード・4択・間をあけたくり返し",
    seoTitle: "生物基礎の用語の覚え方：カード・4択・くり返し",
    description:
      "生物基礎の用語は、意味を自分のことばで言えること、まちがえやすい用語と比べることが大切です。カード・4択クイズ・間をあけたくり返しで覚える方法を説明します。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["biology"],
  },
  {
    slug: "kiso-study-plan",
    title: "共通テスト 生物基礎の勉強の進め方：用語 → 章別の練習 → 模擬試験",
    seoTitle: "共通テスト 生物基礎の勉強法：用語→練習→模試",
    description:
      "生物基礎を共通テストに向けて勉強する進め方を、用語を覚える、章ごとに練習する、模擬試験で時間をはかって解く、苦手な章に戻る、の4段階で提案します。",
    published: "2026-11-29",
    updated: "2026-11-29",
    tags: ["biology"],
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
 * Next.js の metadata は「浅い合成」で、ページで openGraph を書くとレイアウトの openGraph が丸ごと置き換わるので、
 * サイト名・言語・画像もここに書く（画像はサイト共通の src/app/opengraph-image.tsx が作るもの）。
 *
 * @param slug 記事の名前
 * @returns Next.js の metadata
 */
export function articleMetadata(slug: string): Metadata {
  const a = getArticle(slug);
  const path = `/articles/${a.slug}`;
  const title = a.seoTitle ?? a.title;
  return {
    title,
    description: a.description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      locale: "ja_JP",
      url: path,
      title,
      description: a.description,
      publishedTime: a.published,
      modifiedTime: a.updated,
      images: [{ url: "/opengraph-image", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: a.description,
      images: [{ url: "/twitter-image", width: 1200, height: 630 }],
    },
  };
}
