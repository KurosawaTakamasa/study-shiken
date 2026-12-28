/*
  ================================================================
  問題データの「型」の定義
  ================================================================
  このファイルでは、1問分のデータが「どんな項目を持ち、各項目に何が入るか」を決めます。
  仕様は docs/spec/02-data-model.md の1章です。

  なぜ shared/ に置くのか：
    同じ型を、画面（Next.js）・サーバー（Lambda）・スクリプト（取り込みや形式チェック）の
    すべてで使うためです。それぞれに型を書くと、どれか1つだけ直し忘れてデータが食い違います。
    そのため、shared/ には React や AWS に依存しない「純粋な」型と関数だけを置きます。

  型（type）とは：
    TypeScript で「この変数にはこういう形の値が入る」と宣言したものです。
    形の違う値を入れようとすると、プログラムを動かす前（ビルド時）にエラーで教えてくれます。
    ただし型はビルド時にしか働かないので、JSON ファイルの中身のように
    「実行時に読み込むデータ」は、別に question-schema.ts で確かめます。
*/

import type { LessonMovie } from "../lesson-movie";

// ----------------------------------------------------------------
// 1. 分類（分野・細かい分野・難易度）
// ----------------------------------------------------------------

/*
  「as const」を付けると、配列の中身が「ただの文字列」ではなく
  「"algorithm" か "security" のどちらか」という決まった値として扱われます。
  その配列から型を作る（typeof CATEGORIES[number]）ことで、
  値の一覧（実行時に使う）と型（ビルド時に使う）を1か所で管理できます。
*/

/** 分野の一覧。画面では CATEGORY_LABELS の日本語で表示する */
export const CATEGORIES = ["algorithm", "security"] as const;

/** 分野：algorithm（アルゴリズム・プログラミング）か security（情報セキュリティ） */
export type Category = (typeof CATEGORIES)[number];

/** 分野を画面に表示するときの日本語 */
export const CATEGORY_LABELS: Record<Category, string> = {
  algorithm: "アルゴリズム・プログラミング",
  security: "情報セキュリティ",
};

/** アルゴリズム分野の細かい分野（subCategory） */
export const ALGORITHM_SUB_CATEGORIES = [
  "basic", //       変数・代入・演算
  "control", //     条件分岐・繰返し
  "array", //       配列
  "string", //      文字列処理
  "search", //      探索
  "sort", //        整列
  "recursion", //   再帰
  "stack-queue", // スタック・キュー
  "list", //        リスト
  "tree-graph", //  木・グラフ
  "numeric", //     数値計算・進数
  "oop", //         クラス・オブジェクト
] as const;

/** セキュリティ分野の細かい分野（subCategory） */
export const SECURITY_SUB_CATEGORIES = [
  "management", // セキュリティ管理・ルール
  "threat", //     脅威と対策
  "auth", //       認証・アクセス制御
  "crypto", //     暗号・電子署名
  "network", //    ネットワークのセキュリティ
  "incident", //   インシデント対応
] as const;

/*
  細かい分野（どちらかの分野のもの）。
  以前は、既存の135問を取り込んだ直後の仮の値として「未分類（unclassified）」もありましたが、
  M8（2026-11-12）で全問に分類を付け終えたので消しました。
  これで、分類のない問題は型チェックと形式チェック（npm run content:check）で必ずエラーになります。
*/
export type SubCategory =
  | (typeof ALGORITHM_SUB_CATEGORIES)[number]
  | (typeof SECURITY_SUB_CATEGORIES)[number];

/** 分野ごとに、使ってよい細かい分野の一覧（形式チェックで、組合せの誤りを見つけるのに使う） */
export const SUB_CATEGORIES_BY_CATEGORY: Record<Category, readonly SubCategory[]> = {
  algorithm: ALGORITHM_SUB_CATEGORIES,
  security: SECURITY_SUB_CATEGORIES,
};

/**
 * 細かい分野を画面に表示するときの日本語（結果画面の分野別の表で使う）。
 * Record<SubCategory, string> と型を付けているので、分野を増やしたのに
 * ここを書き忘れると、型チェック（npm run build）でエラーになって気づけます。
 */
export const SUB_CATEGORY_LABELS: Record<SubCategory, string> = {
  basic: "変数・代入・演算",
  control: "条件分岐・繰返し",
  array: "配列",
  string: "文字列処理",
  search: "探索",
  sort: "整列",
  recursion: "再帰",
  "stack-queue": "スタック・キュー",
  list: "リスト",
  "tree-graph": "木・グラフ",
  numeric: "数値計算・進数",
  oop: "クラス・オブジェクト",
  management: "セキュリティ管理・ルール",
  threat: "脅威と対策",
  auth: "認証・アクセス制御",
  crypto: "暗号・電子署名",
  network: "ネットワークのセキュリティ",
  incident: "インシデント対応",
};

/** 難易度：1＝基礎、2＝標準、3＝応用 */
export const DIFFICULTIES = [1, 2, 3] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/** 難易度を画面に表示するときの日本語 */
export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  1: "基礎",
  2: "標準",
  3: "応用",
};

// ----------------------------------------------------------------
// 2. 選択肢の記号
// ----------------------------------------------------------------

/** 選択肢の記号の一覧（並び順そのものに意味がある。1番目の選択肢が「ア」） */
export const CHOICES = ["ア", "イ", "ウ", "エ", "オ", "カ", "キ", "ク", "ケ", "コ"] as const;

/** 選択肢の記号：「ア」〜「コ」 */
export type Choice = (typeof CHOICES)[number];

// ----------------------------------------------------------------
// 3. 問題文・解説で使う「部品（ブロック）」
// ----------------------------------------------------------------
/*
  問題文は、段落・プログラム・表などの「部品」を上から順に並べた配列で表します。
  どの部品かは t という項目で見分けます（t は type の頭文字）。
  このように「共通の項目の値で種類を見分ける型の組合せ」を、
  TypeScript では判別可能なユニオン型（discriminated union）と呼びます。

  文章の中では、次の書き方が使えます（表示部品 InlineText が解釈します）。
    {{a}} … 「a」と書かれた空欄の枠。{{}} は文字のない空欄
    **語句** … 太字
*/

/** 文章を1つだけ持つ部品 */
export type TextBlock = {
  /*
    lead     … 問題の最初の指示文（画面では「問1」などの番号を前に付ける）
    p        … ふつうの段落
    label    … 見出しのラベル（例：〔プログラム〕）
    setsumon … 設問
    code     … 擬似言語のプログラム（改行と字下げをそのまま表示する）
    cap      … 図や表の題名
    note     … 注記
    h        … 見出し（主に解説で使う）
  */
  t: "lead" | "p" | "label" | "setsumon" | "code" | "cap" | "note" | "h";
  text: string;
};

/** 表 */
export type TableBlock = {
  t: "table";
  head: string[]; //     見出しの行
  rows: string[][]; //   各行（1行が「セルの文字列の配列」）
  center?: number[]; //  中央揃えにする列の番号（0から数える）。省略できる
  caption?: string; //   表の題名。省略できる
};

/** 枠で囲んだ図（社内ルールの一覧など） */
export type BoxBlock = {
  t: "box";
  lines: string[]; // 1要素が1行。「・」で始まる行はぶら下げて表示する
  caption?: string;
};

/** 図（2分木やグラフなど）。SVG＝図を文字で書く形式 */
export type SvgBlock = {
  t: "svg";
  svg: string; // "<svg ...>...</svg>" という文字列そのもの
  /*
    読み上げ用の図の説明（2026-11-29 に必須に）。目の見えない人が使う読み上げソフト（スクリーンリーダー）は
    図の線や円を読めないので、図に何が描いてあるか（節と枝のつながり、辺の重みなど）を文で伝えます。
    問題文に載っている図の説明なので、正解の手がかりになることは書いてもかまいませんが、答えそのものは書きません。
  */
  alt: string;
  caption?: string;
};

/** 箇条書き（解説で使う） */
export type UlBlock = {
  t: "ul";
  items: string[];
};

/** 解答群：1行に1つずつ並べる形 */
export type ListBlock = {
  t: "list";
  items: string[];
};

/** 解答群：横に cols 列ずつ並べる形 */
export type GridBlock = {
  t: "grid";
  items: string[];
  cols?: number; // 省略したら4列
};

/** 解答群：表の形（空欄 a と b の組合せを選ぶ問題など） */
export type ChoicesBlock = {
  t: "choices";
  head: string[]; //     例：["a", "b"]
  rows: string[][]; //   例：[["1", "2"], ["3", "4"]]。1行が1つの選択肢
  center?: number[];
};

/** 解答群の部品（問題に必ず1つだけある） */
export type AnswerGroupBlock = ListBlock | GridBlock | ChoicesBlock;

/** 問題文で使える部品 */
export type Block = TextBlock | TableBlock | BoxBlock | SvgBlock | AnswerGroupBlock;

/** 解説で使える部品 */
export type ExplBlock = TextBlock | TableBlock | SvgBlock | UlBlock;

// ----------------------------------------------------------------
// 4. 1問分のデータ（本文 と 正解・解説 の2つに分ける）
// ----------------------------------------------------------------
/*
  1問を「本文（QuestionBody）」と「正解・解説（QuestionKey）」に分けて持ちます。
  本文は解く前にブラウザへ送ってよいものですが、正解・解説はサーバー側だけに置きます。
  1つの型にまとめておくと、本文を送るつもりで正解まで送ってしまう事故が起きやすいため、
  最初から別の型・別のファイルにしています（CLAUDE.md の「絶対に守るルール」1）。
*/

/** 問題の出どころ：legacy＝既存リポジトリ 2026_ymg_fe から取り込んだ問題、original＝新しく作った問題 */
export type QuestionSource = "legacy" | "original";

/*
  問題の状態（作ってから公開するまでの流れ。docs/spec/06-question-pool.md の4章）
    draft     … 作っただけ
    verified  … AI の検証で、正解が一致した
    reviewed  … 開発者が目視で確認した（本番に投入してよい）
    published … 本番の DB に投入した
    discarded … 直せずに使わないことにした
*/
export const QUESTION_STATUSES = ["draft", "verified", "reviewed", "published", "discarded"] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

/** 問題本文：解く前に画面へ送ってよい部分 */
export type QuestionBody = {
  id: string; //                "alg-0001" や "sec-0001"。正解・解説と結びつけるのに使う
  source: QuestionSource;
  category: Category;
  subCategory: SubCategory;
  difficulty: Difficulty;
  theme: string; //             テーマ（例：回文の判定）
  blocks: Block[]; //           問題文（部品を上から順に並べたもの）
  optionCount: number; //       選択肢の数（解答ボタンの数）。解答群の部品から決まる
  status: QuestionStatus;
};

/** トレース表：プログラムを1行ずつ動かしたときの、変数の値の移り変わり */
export type TraceTable = {
  caption: string;
  head: string[]; //  例：["行", "i", "j", "c"]
  rows: string[][];
};

/** 正解・解説：サーバー側だけに置く部分 */
export type QuestionKey = {
  id: string; //                         QuestionBody の id と同じ
  answer: Choice; //                     正解の記号
  aim: string; //                        出題のねらい
  expl: ExplBlock[]; //                  解説
  choiceNotes: [Choice, string][]; //    すべての選択肢の解説。例：[["ア", "…"], ["イ", "…"]]
  traceTable?: TraceTable; //            アルゴリズムのトレース表（M8 で付け、M11 で表示する）
  movie?: LessonMovie; //                動画解説。問題のファイルには書かず、採点のあとに API が足す（docs/spec/26-lesson-movies.md）
};
