/*
  ================================================================
  解説記事の一覧（題名・説明・公開日など）
  ================================================================
  解説記事（/articles/<名前>）は、検索から来た人に「科目Bとはどんな試験か」「どう練習するか」を説明し、
  このサイトの模擬試験や練習へ案内するためのページです（SEO の C。docs/spec/03-features.md 9章）。

  記事の本文は、1記事につき1つのファイル（src/app/articles/<名前>/page.tsx）に書きます。
  ここには「記事の一覧に必要な情報」だけをまとめておき、次の3か所から読みます。
    - 記事の一覧（src/app/articles/page.tsx）
    - sitemap.xml（src/app/sitemap.ts）
    - 記事のページの題名・説明・構造化データ（下の articleMetadata と、src/components/article/ArticlePage.tsx）
  題名や説明を1か所に書いておけば、一覧と記事のページで食い違うことがありません。

  ■ 記事を足すときの手順
    1. 下の ARTICLES に1件足す（slug は URL に使う名前。英小文字とハイフン）
    2. src/app/articles/<slug>/page.tsx を作る（ほかの記事のファイルを手本にする）
    3. 数字や制度のことは、docs/research/ の事実集（IPA の公式資料で確かめたもの）にあることだけを書き、
       記事の末尾に出典を載せる
    4. 説明（description）は 120 文字以内にする（下の ARTICLE_DESCRIPTION_MAX_LENGTH。articles.test.ts で確かめる）
*/

import type { Tag } from "@study-shiken/roadmap/topics";
import type { Metadata } from "next";

// "./brand" と相対パス（このファイルから見た場所）で書いているのは、単体テスト（articles.test.ts）からも読めるようにするためです。
// Vitest には "@/"（src/ を指す別名）の設定がないので、"@/lib/brand" と書くと、テストのときに見つけられません。
// （下の SubCategory は型だけの import で、実行のときには消えるので、"@/" のままで困りません）
import { SITE_NAME } from "./brand";
import { OG_IMAGE_ALT, OG_IMAGE_SIZE, SEO_DESCRIPTION_MAX_LENGTH, seoTitle, SITE_OG_IMAGE_PATH, SITE_TWITTER_IMAGE_PATH } from "./seo";
import type { Category, SubCategory } from "@/types/question";

/** 記事1本分の情報 */
export type ArticleMeta = {
  /** URL に使う名前（/articles/<slug>） */
  slug: string;
  /** 記事の題名（ページの見出し h1 と、検索結果の題名に使う） */
  title: string;
  /** 記事の説明（一覧と、検索結果の題名の下に出る。120文字くらいまで） */
  description: string;
  /** 公開日（"2026-11-15" の形。ISO 8601 という、日付の国際的な書き方） */
  published: string;
  /** 最後に内容を変えた日（同じ形）。制度の情報を直したら、ここも変える */
  updated: string;
  /**
   * 記事の最後の「今日の1問」に並べる問題の細かい分野（"array" など。shared/types/question.ts の SubCategory）。
   * 記事の内容に近い分野の問題を並べると、読んだあとにそのまま同じ分野の問題を解いてもらえます。
   * 省略した記事（試験の全体の話など）は、分野を問わず、新しく配信したものから並べます。
   * ここ（記事の一覧）に書いておくのは、記事のページ（ArticlePage）と E2E テストの両方から同じ値を読むためです。
   * readonly ＝ 「この配列は書き換えない」という印
   */
  relatedSubCategories?: readonly SubCategory[];
  /**
   * 記事の話題（packages/roadmap の Tag。G-4。2026-12-06）。記事の最後の「次のステップ」で、
   * 話題に合う練習の回と、範囲の重なるほかの試験を選ぶのに使う（packages/roadmap の recommendNext）。
   * 書かないときは、この試験の話題（roadmap の nodes.ts の tags）を使う。
   */
  tags?: readonly Tag[];
};

/**
 * 説明（description）の長さの上限。検索結果では、説明が長いと後ろが「…」で切れるためです。
 * 2026-11-21 より後に足す記事は、この長さに収めます（それより前の記事には、これより長いものがあります。
 * どの記事が対象かは、articles.test.ts に書いてあります）。
 */
export const ARTICLE_DESCRIPTION_MAX_LENGTH = SEO_DESCRIPTION_MAX_LENGTH; // ほかのページと同じ長さ（src/lib/seo.ts）

/** 記事の一覧（上から順に、記事の一覧のページに並ぶ） */
export const ARTICLES: ArticleMeta[] = [
  // 並びは「読む順」：試験の全体 → 合格点 → 過去問（公開問題）→ 勉強法 → 勉強時間と計画 → 擬似言語の読み方 → トレース
  //   → アルゴリズム → 探索 → 整列 → 再帰 → スタック・キュー・連結リスト → クラス → 二分木・グラフ → セキュリティ → 時間配分
  // 過去問を合格点のすぐあとに置くのは、「どんな試験か」を知った人が次に探すのが「本物の問題」だからです。
  // 勉強時間を勉強法のすぐあとに置くのは、勉強法の記事の「段階」を、そのまま計画に使うからです。
  // 再帰とスタック・キュー・連結リストをアルゴリズムのすぐあとに置くのは、アルゴリズムの記事の「処理の型」で
  // 数行だけ触れた型を、1つずつ深く説明する記事だからです（アルゴリズムの記事から、その2本へリンクしている）。
  // クラスと二分木・グラフの2本（2026-11-21）も同じ理由で、そのあとに置きます。クラスを先にするのは、連結リストの記事で
  // クラスのインスタンスを使っていて、続けて読むと分かりやすいからです。
  // 探索と整列の2本（2026-11-24）は、アルゴリズムの記事の「処理の型」の表で、いちばん上の2行（探索・整列）を深く説明する記事なので、
  // アルゴリズムの記事のすぐあと（再帰の前）に置きます。
  {
    slug: "kamoku-b-overview",
    title: "基本情報 科目Bとは？ 試験の形式・出題範囲・合格の条件",
    description:
      "基本情報技術者試験の科目Bは、100分で20問を解く試験です。出題範囲（アルゴリズムとプログラミング16問・情報セキュリティ4問）、科目Aとの関係、合格の条件、以前の午後試験から変わった点を、IPA の公式資料をもとにまとめました。",
    published: "2026-11-15",
    // 2026-11-16：すべて無料にしたので、案内の文を直した。2026-11-18：新しい記事へのリンクを本文に足した
    // 2026-11-21：「何から始めればよいか」に、過去問の記事と勉強時間の記事へのリンクを足した
    // 2026-11-23：CBT の段落から時間配分の記事へのリンクを足した（「基本情報 科目b」はこの記事が受け持つ。docs/spec/03-features.md 9-1）
    // 2026-11-28：CBT 休止の記事へのリンクを足した
    updated: "2026-11-28",
    tags: ["algorithm", "programming", "security"],
  },
  {
    slug: "kamoku-b-passing-score",
    title: "基本情報 科目Bの合格点は何問正解？ 600点の意味とIRTのしくみ",
    description:
      "基本情報技術者試験の科目Bは1,000点満点で600点以上が合格の基準です。採点は IRT（項目応答理論）で「配点割合はない」ため、何問正解で合格とは言い切れません。その理由と練習での目標の考え方を、IPA の公式資料をもとに説明します。",
    published: "2026-11-18",
    updated: "2026-11-18",
    tags: ["algorithm", "programming", "security"],
  },
  {
    slug: "kamoku-b-past-questions",
    title: "基本情報 科目Bの過去問はどこにある？ 公開問題・サンプル問題の一覧と使い方",
    description:
      "科目Bの過去問として IPA が公開しているのは、サンプル問題、その20問セット、令和5〜8年度の公開問題（各6問）です。公開日・問題数・解説の有無の一覧と、解く順番、足りない分の練習の選び方をまとめました。",
    published: "2026-11-21",
    updated: "2026-11-21",
    tags: ["algorithm", "programming", "security"],
    // relatedSubCategories は書かない（試験の全体の話なので、「今日の1問」は分野を問わず新しいものを並べる）
  },
  {
    slug: "kamoku-b-study-method",
    title: "基本情報 科目B対策の勉強法｜読めない・追えない・間に合わない別",
    description:
      "基本情報技術者試験の科目B対策を、つまずき方（擬似言語が読めない・動きを追えない・時間が間に合わない）ごとに説明します。記事専用の例題でトレース表の書き方を示し、情報セキュリティの対策、教材の選び方、本番形式での仕上げ方もまとめました。",
    published: "2026-11-18",
    // 2026-11-21：「全体の流れ」に勉強時間の記事、「教材の選び方」に過去問の記事へのリンクを足した
    // 2026-11-24：「処理の型を知る」の終わりに、探索・整列の記事へのリンクを足した
    updated: "2026-11-24",
    tags: ["algorithm", "programming", "security"],
    relatedSubCategories: ["basic", "control", "array"],
  },
  {
    slug: "kamoku-b-study-time",
    title: "基本情報 科目Bの勉強時間の目安｜何時間より「何問をどの順で」解くか",
    description:
      "科目Bの勉強時間に、公式の目安はありません。時間数のかわりに「読める・追える・時間内に解ける」の段階ごとに、何を何問解くかで計画を立てる方法と、受験日から逆算した1か月・3か月の計画の例を紹介します。",
    published: "2026-11-21",
    // 2026-11-23：「進み具合の確かめ方」に、連続学習日数・学習日記・結果のシェアの段落を足した
    // 2026-11-28：CBT 休止のお知らせから休止期間の記事へのリンクを足した
    updated: "2026-11-28",
    tags: ["algorithm", "programming", "security"],
    // 計画の最初の段階（読める・追える）で解く、基本・制御・配列の問題を並べる（勉強法の記事と同じ）
    relatedSubCategories: ["basic", "control", "array"],
  },
  {
    slug: "kamoku-b-pseudocode",
    title: "基本情報 科目Bの擬似言語の読み方｜記号の早見表と間違えやすい点",
    description:
      "基本情報技術者試験 科目Bの擬似言語の記号と書き方を、IPA の記述形式をもとに早見表にまとめました。代入の「←」、演算子の優先順位、elseif や do … while など読み違えやすい点を、短い例と例題のトレース表で説明します。",
    published: "2026-11-18",
    // 2026-11-21：「普段のプログラム言語と違うところ」に、クラスの記事と二分木・グラフの記事へのリンク（7.「.」の説明を含む）を足した
    updated: "2026-11-25",
    tags: ["algorithm", "programming"],
    relatedSubCategories: ["basic", "control", "array"],
  },
  {
    slug: "kamoku-b-trace",
    title: "基本情報 科目Bのトレースのやり方｜トレース表の書き方を1問で解説",
    description:
      "科目Bのプログラムは、変数の値を表に書いて追う「トレース」で読みます。トレース表の作り方を、例題1問を最初から最後まで追って説明し、繰返し・配列・再帰での書き方、よくある間違い、擬似言語を動かして自分の表を確かめる方法を紹介します。",
    published: "2026-11-18",
    // 2026-11-21：「繰返し・配列・関数の呼出しでの書き方」の再帰のところに、再帰の記事へのリンクを足した
    // 2026-11-22：「自分の表を、実行結果と見比べる」に、問題の解説に付いたトレース表で答え合わせする方法を足した
    updated: "2026-11-25",
    tags: ["algorithm", "programming"],
    relatedSubCategories: ["control", "array", "recursion"],
  },
  {
    slug: "kamoku-b-algorithm",
    title: "科目Bアルゴリズムの解き方｜1問を解く手順と処理の型",
    description:
      "基本情報技術者試験の科目Bで20問中16問を占めるアルゴリズムの問題を、本番でどう解くかを説明します。問題の形、選択肢の違いからトレースする範囲をしぼる手順、探索・整列・再帰などの処理の型ごとに見るところを、例題で紹介します。",
    published: "2026-11-18",
    // 2026-11-21：「処理の型」の再帰・スタックとキュー・リストのところに、新しい2本の記事へのリンクを足した
    // 2026-11-21：同じ表の木・グラフに二分木・グラフの記事へのリンクを付け、クラス・オブジェクトの行（クラスの記事へのリンク）を足した
    // 2026-11-24：同じ表の探索・整列に、探索・整列の記事へのリンクを付けた
    updated: "2026-11-24",
    tags: ["algorithm", "programming"],
    relatedSubCategories: ["search", "sort", "recursion"], // 記事の「処理の型」の章で取り上げる探索・整列・再帰
  },
  {
    slug: "kamoku-b-search",
    title: "基本情報 科目Bの探索｜線形探索と二分探索の読み方とトレース",
    description:
      "科目Bの探索のプログラムを、記事専用の例題2問で説明します。二分探索の low・high・mid の動きを表で追う方法、「÷ 2 の商」や繰返しの条件などのよくある間違い、比べる回数の違いもまとめました。",
    published: "2026-11-24",
    updated: "2026-11-24",
    tags: ["algorithm", "programming"],
    relatedSubCategories: ["search"],
  },
  {
    slug: "kamoku-b-sort",
    title: "基本情報 科目Bの整列（ソート）｜バブル・選択・挿入ソートを表で追う",
    description:
      "科目Bの整列のプログラムを、外側の繰返しの1周ごとに配列を書く表で説明します。3つの整列で1周ごとに決まることの違い、2つの配列をそろえて並べかえる例題、よくある間違いもまとめました。",
    published: "2026-11-24",
    updated: "2026-11-24",
    tags: ["algorithm", "programming"],
    relatedSubCategories: ["sort"],
  },
  {
    slug: "kamoku-b-recursion",
    title: "基本情報 科目Bの再帰の読み方｜呼出しを表に書いて追う",
    description:
      "科目Bの再帰のプログラムを、呼出しを1行ずつ表に書き、字下げで深さを表して追う方法を説明します。出力の順を問う例題を最後まで追い、終わる条件の見落としなどのよくある間違いと、全部を追わずに済ませる工夫も紹介します。",
    published: "2026-11-21",
    updated: "2026-11-21",
    tags: ["algorithm", "programming"],
    relatedSubCategories: ["recursion"],
  },
  {
    slug: "kamoku-b-data-structures",
    title: "科目Bのスタック・キュー・連結リスト｜擬似言語での読み方",
    description:
      "スタックとキューの違い、配列で作るときに見る先頭・末尾の位置と空の条件、連結リストの参照のたどり方を、記事専用の例題2問で説明します。参照の付け替えの順や、空のときの扱いなど、よくある間違いもまとめました。",
    published: "2026-11-21",
    updated: "2026-11-21",
    tags: ["algorithm", "programming"],
    relatedSubCategories: ["stack-queue", "list"],
  },
  {
    slug: "kamoku-b-class",
    // 題名は、後ろに付くサイト名（「｜基本情報技術者試験｜スタディしけん」18字）と合わせて60字に収めている
    title: "基本情報 科目Bのクラス（オブジェクト指向）の読み方｜メンバ変数とメソッドを表で追う",
    description:
      "科目Bのクラスやメンバ変数・メソッド・コンストラクタの意味を、インスタンスごとに箱を書く表で説明します。2つのインスタンスを作る例題を追い、同じインスタンスを指す変数や未定義の参照など、よくある間違いもまとめました。",
    published: "2026-11-21",
    updated: "2026-11-21",
    tags: ["algorithm", "programming"],
    relatedSubCategories: ["oop"],
  },
  {
    slug: "kamoku-b-tree-graph",
    title: "基本情報 科目Bの二分木・グラフの読み方｜配列で表した木と隣接行列",
    description:
      "二分木を配列で表すときの要素番号と左右の子の対応、グラフを表す隣接行列（二次元配列）の読み方を、記事専用の例題2問で説明します。再帰で木をたどる出力の順、行と列の取り違えなど、よくある間違いもまとめました。",
    published: "2026-11-21",
    updated: "2026-11-21",
    tags: ["algorithm", "programming"],
    relatedSubCategories: ["tree-graph"],
  },
  {
    slug: "kamoku-b-security",
    title: "基本情報 科目Bの情報セキュリティ｜どんな場面が出て、どう読むか",
    description:
      "基本情報技術者試験の科目Bでは、20問のうち4問が情報セキュリティの問題です。公開されている問題に出た場面の整理、問題文の読み方（何を守るか・どこがルールと食い違うか）、科目Aとの重なりを、例題つきで説明します。",
    published: "2026-11-18",
    updated: "2026-11-18",
    tags: ["security"],
    relatedSubCategories: ["management", "auth", "incident", "threat"],
  },
  {
    slug: "kamoku-b-time-management",
    title: "科目Bの時間配分｜100分で20問を解き切る考え方と、CBT 形式での練習",
    description:
      "基本情報 科目Bの時間配分を説明します。CBT 方式の試験は100分で20問、1問あたり平均5分です。後回しにする判断、見直しの時間の作り方、当日の流れと、本番に近い CBT 形式の画面で時間を測って練習する方法をまとめました。",
    published: "2026-11-15",
    // 2026-11-16：すべて無料にしたので、案内の文を直した。2026-11-18：新しい記事へのリンクを本文に足した
    // 2026-11-23：検索で「時間配分」と「CBT」の両方が一目で分かるように、説明文と最初の段落を直し、模擬試験の一覧（/mock）へのリンクを足した
    //   （Search Console で 10.8位。docs/research/seo-gsc-2026-11-23.md の提案1）
    // 2026-11-28：CBT 休止のお知らせから休止期間の記事へのリンクを足した
    updated: "2026-11-28",
    tags: ["algorithm", "programming", "security"],
  },
  {
    slug: "kamoku-b-cbt-suspension",
    // 題名は、後ろに付くサイト名（「｜基本情報技術者試験｜スタディしけん」18字）と合わせて60字に収めている（40＋18＝58字）
    title: "基本情報 科目BのCBT休止期間（2026年末〜2027年1月）の受験計画と対策",
    description:
      "基本情報技術者試験のCBTは2026年12月28日〜2027年1月下旬に一時休止します。12月27日までの年内受験やバウチャー、再受験の30日ルール、再開までの科目Bの勉強計画をIPA公式資料をもとにまとめました。",
    published: "2026-11-28",
    updated: "2026-11-28",
    tags: ["algorithm", "programming", "security"],
  },
];

/**
 * 名前（slug）から記事の情報を探す。
 * 見つからないときはエラーにする（記事のファイルを作ったのに、上の一覧に足し忘れたときに、ビルドで気づけるように）。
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
 * 分野が合う記事が1本もないときに、代わりに出す記事（分野ごとに1本）。
 * たとえば「文字列処理（string）」は、どの記事の relatedSubCategories にも入っていません。
 * そのときでも、アルゴリズムの問題ならアルゴリズムの記事、セキュリティの問題ならセキュリティの記事を出せば、
 * 「この分野の解説記事」のまとまりが空っぽにならず、読む人にも的外れになりません。
 * Record<Category, string> と型を付けているので、分野（Category）を増やしたのにここを書き忘れると、型チェックで気づけます。
 */
const FALLBACK_ARTICLE_BY_CATEGORY: Record<Category, string> = {
  algorithm: "kamoku-b-algorithm",
  security: "kamoku-b-security",
};

/**
 * 「勉強の進め方」の記事（勉強法・勉強時間）。
 * この2本も relatedSubCategories に「基礎・条件分岐・配列」を持っています（記事の中に、その分野の「今日の1問」を
 * 並べるためです）。ただ、中身は特定の分野の解説ではないので、問題のページの「この分野の解説記事」では、
 * 分野そのものを解説する記事（擬似言語の読み方・トレースなど）より後ろに回します。
 * 前は ARTICLES の順のままだったので、「条件分岐・繰返し」の問題に「勉強法」と「勉強時間の目安」だけが並び、
 * 見出しと中身が合っていませんでした（2026-11-21 のレビューで直した）。
 */
const STUDY_PLAN_ARTICLES: ReadonlySet<string> = new Set(["kamoku-b-study-method", "kamoku-b-study-time"]);

/**
 * 問題の細かい分野（subCategory）に合う解説記事を選ぶ（問題のページの「この分野の解説記事」に使う）。
 *
 * ARTICLES のうち、relatedSubCategories にその分野を含む記事を、max 本まで返します。
 * 並べ方は「分野そのものを解説する記事」が先、「勉強の進め方」の記事（上の STUDY_PLAN_ARTICLES）が後です。
 * 分野を解説する記事の中では、relatedSubCategories の数が少ない記事（その分野だけを深く説明する記事）を先にし、
 * 数が同じなら ARTICLES の順（読む順。易しい記事が先）にします。
 * たとえば再帰（recursion）は、トレース・アルゴリズム・再帰の3本の記事に入っていますが、
 * 再帰だけを扱う「再帰の読み方」の記事（分野は1つ）を先に出します。ARTICLES の順のままだと、
 * 再帰の記事は3本目になり、2本までしか出さない問題のページや /single に出なかったためです（2026-11-21 に変えた）。
 * 勉強の進め方の記事の中は、ARTICLES の順のままです。
 * 合う記事が1本もないときは、分野（category）ごとの代わりの記事を1本返します（上の FALLBACK_ARTICLE_BY_CATEGORY）。
 *
 * 画面や日付に関係しない「純粋な関数」（同じ引数なら必ず同じ結果を返す関数）なので、単体テストで確かめられます。
 *
 * @param subCategory 問題の細かい分野（"array" など）
 * @param category 問題の分野（"algorithm" か "security"）。合う記事がないときの代わりを決めるのに使う
 * @param max 返す記事の数の上限（省略すると2本）
 * @returns 記事の情報の配列（1本以上、max 本以下）
 */
export function pickArticlesForSubCategory(subCategory: SubCategory, category: Category, max = 2): ArticleMeta[] {
  const related = ARTICLES.filter((a) => a.relatedSubCategories?.includes(subCategory));
  /*
    分野の解説の記事は、分野の数が少ない順に並べかえる。
    sort は「比べる関数」が負の数を返すと a を前に、正の数なら b を前にします。数が同じとき（0 を返したとき）は、
    元の並び（ARTICLES の順）のまま残ります（JavaScript の sort は、同じ順位のものの並びを変えない「安定な」並べかえです）。
    filter は新しい配列を作るので、sort しても ARTICLES そのものの並びは変わりません。
  */
  const topical = related
    .filter((a) => !STUDY_PLAN_ARTICLES.has(a.slug))
    .sort((a, b) => (a.relatedSubCategories?.length ?? 0) - (b.relatedSubCategories?.length ?? 0));
  // 分野の解説の記事 → 勉強の進め方の記事、の順につなぐ（勉強の進め方の記事は ARTICLES の順のまま）
  const matched = [...topical, ...related.filter((a) => STUDY_PLAN_ARTICLES.has(a.slug))].slice(0, max);
  if (matched.length > 0) return matched;
  // getArticle を通すので、代わりの記事の名前を打ちまちがえていたら、ここでエラーになって気づける
  return [getArticle(FALLBACK_ARTICLE_BY_CATEGORY[category])];
}

/**
 * 記事の最後の一覧を「関連する記事」と「ほかの記事」に分ける（2026-11-25 の SEO の更新）。
 *
 * なぜ分けるか：以前は、どの記事の最後にも、残りの記事が全部同じ順で並んでいました。
 * それでは、読む人にも検索エンジンにも「この記事と特に関係が深いのはどれか」が伝わりません。
 * そこで、関係の深い記事を先に「関連する記事」としてまとめ、残りを「ほかの記事」に並べます。
 *
 * 「関係が深い」の決め方：
 *   - 分野（relatedSubCategories）が1つでも重なる記事。重なる数が多いものを先にし、同じ数なら ARTICLES の順。
 *     例：「探索」（search）と「アルゴリズムの解き方」（search・sort・recursion）は search が重なる。
 *   - 分野を持たない記事（試験の全体の話：概要・合格点・過去問・時間配分）どうしは、たがいに関連する記事にする。
 *     分野がないので重なりでは決められませんが、同じ「試験のしくみ」の話をしているためです。
 *   - 情報セキュリティの記事のように、どの記事とも重ならないときは、関連する記事は空で、全部が「ほかの記事」になります。
 *
 * 画面や日付に関係しない「純粋な関数」なので、単体テストで確かめられます。
 *
 * @param slug 今読んでいる記事の名前
 * @returns related ＝ 関連する記事（関係の深い順）、others ＝ それ以外の記事（ARTICLES の順）。どちらにも今の記事は入らない
 */
export function splitRelatedArticles(slug: string): { related: ArticleMeta[]; others: ArticleMeta[] } {
  const current = getArticle(slug);
  const mine = current.relatedSubCategories ?? [];
  const candidates = ARTICLES.filter((a) => a.slug !== slug);

  /** 記事 a と今の記事の「関係の強さ」。0 なら関連しない */
  const score = (a: ArticleMeta): number => {
    const theirs = a.relatedSubCategories ?? [];
    // どちらも分野を持たない（試験の全体の話）なら関連する、とみなす
    if (mine.length === 0 && theirs.length === 0) return 1;
    return theirs.filter((s) => mine.includes(s)).length;
  };

  // sort は安定（同じ値なら元の順＝ARTICLES の順のまま）なので、同じ強さの記事は読む順に並びます
  const related = candidates.filter((a) => score(a) > 0).sort((a, b) => score(b) - score(a));
  const others = candidates.filter((a) => score(a) === 0);
  return { related, others };
}

/**
 * "2026-11-15" を「2026年11月15日」にする。
 * new Date() で変換しないのは、サーバーの時刻の設定（タイムゾーン）によって、日付が1日ずれることがあるためです。
 *
 * @param iso "2026-11-15" の形の日付
 * @returns 「2026年11月15日」の形の文字
 */
export function formatArticleDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}

/**
 * 記事のページの metadata（題名・説明・正規の URL・SNS のカード）を作る。
 *
 * openGraph と twitter をここで書き直しているのは、Next.js の metadata が「浅い合成」だからです。
 * ページで openGraph を書くと、レイアウト（layout.tsx）の openGraph は丸ごと置き換わります。
 * そこで、サイト名や言語など、レイアウトと同じ項目もここに書いています。
 * カードの画像（src/app/opengraph-image.tsx・twitter-image.tsx がビルドのときに作る画像）も同じで、
 * ページで openGraph を書くと、上の階層の画像は引き継がれません（ビルドした HTML で確認）。
 * そこで、画像の URL もここに書いています。記事ごとの画像はまだなく、サイト共通の画像を使います。
 *
 * @param slug 記事の名前
 * @returns Next.js の metadata
 */
export function articleMetadata(slug: string): Metadata {
  const a = getArticle(slug);
  const path = `/articles/${a.slug}`;
  return {
    // 題名に「基本情報」が入っている記事は、後ろの「基本情報技術者試験」を付けない（src/lib/seo.ts の seoTitle）
    title: seoTitle(a.title),
    description: a.description,
    alternates: { canonical: path },
    openGraph: {
      // type: "article" ＝ 「このページは記事です」という印。公開日・更新日も伝えられる
      type: "article",
      siteName: SITE_NAME,
      locale: "ja_JP",
      url: path,
      title: a.title,
      description: a.description,
      publishedTime: a.published,
      modifiedTime: a.updated,
      images: [{ url: SITE_OG_IMAGE_PATH, width: OG_IMAGE_SIZE.width, height: OG_IMAGE_SIZE.height, alt: OG_IMAGE_ALT }],
    },
    twitter: {
      card: "summary_large_image",
      title: a.title,
      description: a.description,
      images: [{ url: SITE_TWITTER_IMAGE_PATH, width: OG_IMAGE_SIZE.width, height: OG_IMAGE_SIZE.height, alt: OG_IMAGE_ALT }],
    },
  };
}
