/*
  ================================================================
  セットの内訳（細かい分野ごと・難易度ごとの問題数）を数える関数と、
  開始画面の説明文（検索結果に出る description）を作る関数
  ================================================================
  セットの開始画面（src/app/sets/[setId]/page.tsx）で使います（2026-11-18 の SEO の更新）。

  ■ なぜ作ったか
    模擬試験・練習の開始画面は40ページありますが、以前は「第◯回」の部分以外の文章がほぼ同じでした。
    中身がほぼ同じページがたくさんあると、検索エンジンに「重複したページ」と見なされ、
    検索結果に出にくくなることがあります。そこで、回ごとに違う情報
    （どの分野が何問あるか、難易度ごとに何問あるか）を画面と説明文に入れて、ページごとの違いを出します。

  ■ 出してよい情報・出さない情報（CLAUDE.md の「絶対に守るルール」1）
    出すのは「細かい分野（subCategory）」と「難易度」の問題数だけです。
    問題の本文・テーマ名（例：回文の判定）・正解・解説は出しません。解く前に中身が分かってしまうからです。
    分野の名前（例：配列、整列）は、1問ずつモードの絞り込みや結果画面でも見せているものなので、出して問題ありません。

  ■ このファイルがファイルを読まない理由
    ここにあるのは、受け取った値から計算するだけの「純粋な関数」です（同じ入力なら必ず同じ結果）。
    ファイルを読む部分（問題本文の読み込み）は src/lib/sets.ts に任せているので、
    単体テスト（set-summary.test.ts）から、そのまま呼んで確かめられます。
*/
import {
  CATEGORIES,
  CATEGORY_LABELS,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  SUB_CATEGORIES_BY_CATEGORY,
  SUB_CATEGORY_LABELS,
  type Category,
  type Difficulty,
  type QuestionBody,
  type SubCategory,
} from "../../shared/types/question";
import type { ExamMode } from "../../shared/grading";

/*
  Pick<型, "キー" | "キー"> ＝ 型のうち、指定したキーだけを取り出した型を作る TypeScript の書き方です。
  内訳を数えるのに使うのは分野・細かい分野・難易度だけなので、それ以外（本文やテーマ）は受け取りません。
  受け取らなければ、うっかり画面に出してしまうこともありません。
*/
/** 内訳を数えるのに使う、問題本文の一部 */
export type SummaryInput = Pick<QuestionBody, "category" | "subCategory" | "difficulty">;

/** 細かい分野1つ分の行（例：配列 3問） */
export type SubCategoryCount = {
  subCategory: SubCategory;
  label: string; // 画面に出す日本語（例：配列）
  count: number;
};

/** 分野（アルゴリズム・セキュリティ）1つ分のまとまり */
export type CategoryGroup = {
  category: Category;
  label: string; // 画面に出す日本語（例：アルゴリズム・プログラミング）
  count: number; // この分野の問題数の合計
  subCategories: SubCategoryCount[]; // 問題数の多い順
};

/** セットの内訳 */
export type SetSummary = {
  groups: CategoryGroup[]; // 問題が1問以上ある分野だけ（アルゴリズム → セキュリティの順）
  difficulties: { difficulty: Difficulty; label: string; count: number }[]; // 基礎 → 標準 → 応用の順（0問も含む）
};

/**
 * セットの問題の内訳を数える。
 *
 * 細かい分野は「問題数の多い順」に並べます。同じ数のときは、型の定義（shared/types/question.ts）の順にします。
 * 並び方を毎回同じにしておくと、ビルドのたびに画面や説明文が入れかわることがありません。
 *
 * @param bodies セットの問題（分野・細かい分野・難易度だけ）
 * @returns 分野ごとのまとまりと、難易度ごとの問題数
 */
export function summarizeSet(bodies: readonly SummaryInput[]): SetSummary {
  const groups: CategoryGroup[] = CATEGORIES.map((category) => {
    const inCategory = bodies.filter((b) => b.category === category);
    const subCategories = SUB_CATEGORIES_BY_CATEGORY[category]
      .map((sub) => ({
        subCategory: sub,
        label: SUB_CATEGORY_LABELS[sub],
        count: inCategory.filter((b) => b.subCategory === sub).length,
      }))
      .filter((row) => row.count > 0)
      /*
        sort は、比べる関数が 0 を返した（同じ数の）ものの順を変えません（「安定なソート」。JavaScript の決まり）。
        なので、同じ数のものは、上の map で並べた「型の定義の順」のまま残ります。
      */
      .sort((a, b) => b.count - a.count);
    return { category, label: CATEGORY_LABELS[category], count: inCategory.length, subCategories };
  }).filter((g) => g.count > 0);

  const difficulties = DIFFICULTIES.map((difficulty) => ({
    difficulty,
    label: DIFFICULTY_LABELS[difficulty],
    count: bodies.filter((b) => b.difficulty === difficulty).length,
  }));

  return { groups, difficulties };
}

/**
 * 説明文に書く分野の数の上限を、モードごとに返す。
 * 練習（5問）は分野が多くても5個なので全部書き、模擬試験（20問）は多い順に4個までにします。
 *
 * @param mode "mock"（模擬試験）か "practice"（練習）
 */
export function featureSubCategoryLimit(mode: ExamMode): number {
  return mode === "mock" ? 4 : 5;
}

/**
 * 説明文に入れる「この回の特徴」の文を作る。
 *
 * 例（模擬試験）：「おもな分野は配列3問、木・グラフ3問、スタック・キュー2問、文字列処理2問など。難易度は基礎6問・標準10問・応用4問。」
 * 例（練習）：「分野は文字列処理2問、スタック・キュー1問、木・グラフ1問、脅威と対策1問。難易度は基礎1問・標準3問・応用1問。」
 *
 * 分野の名前には「木・グラフ」のように「・」を含むものがあるので、分野と分野の区切りは「、」にしています。
 * 分野は、アルゴリズムとセキュリティを合わせて、問題数の多い順に maxSubCategories 個までにします
 * （模擬試験は分野が10個以上あり、全部書くと説明文が長くなりすぎるため）。
 *
 * @param summary セットの内訳（summarizeSet の結果）
 * @param maxSubCategories 書く分野の数の上限
 * @returns 特徴の文
 */
export function setFeatureText(summary: SetSummary, maxSubCategories: number): string {
  // 分野をまたいで、問題数の多い順に並べ直す（同じ数なら、アルゴリズム → セキュリティの順のまま）
  const all = summary.groups.flatMap((g) => g.subCategories).sort((a, b) => b.count - a.count);
  const shown = all.slice(0, maxSubCategories);
  const subText = shown.map((s) => `${s.label}${s.count}問`).join("、");
  // 書ききれなかった分野があるときだけ「など」を付け、「おもな分野は」と書く
  const subSentence = all.length > shown.length ? `おもな分野は${subText}など。` : `分野は${subText}。`;
  const diffText = summary.difficulties
    .filter((d) => d.count > 0)
    .map((d) => `${d.label}${d.count}問`)
    .join("・");
  return `${subSentence}難易度は${diffText}。`;
}

/**
 * 説明文の長さの上限（文字数）。
 * 検索結果では、説明文はおよそ120文字までが表示されやすく、それより後ろは「…」で切れることがあります
 * （src/lib/seo.ts の publicPage）。「会員登録なしでも解けます」「全問に解説つき」はクリックを決める言葉なので、
 * 切れないように、説明文全体をこの長さに収めます。
 */
export const DESCRIPTION_MAX_LENGTH = 120;

/**
 * 開始画面の説明文（description）を作る。
 *
 * 形は「基本情報技術者試験 科目Bの（セットの名前）。（回ごとの特徴）（無料かどうか）全問に解説つき。」です。
 * 回ごとの特徴（setFeatureText）は、セットの名前のすぐあとに置きます。ページごとに違う部分を前のほうに置くためです。
 *
 * 問題数・試験時間（例：20問・100分）は書きません。ページの題名（「科目B 模擬試験 第1回（20問・100分、無料）」）と
 * 同じことのくり返しになり、説明文の字数をむだに使うためです。
 *
 * 説明文が DESCRIPTION_MAX_LENGTH を超えるときは、特徴の文に書く分野の数を1つずつ減らして、上限に収まる形を探します。
 * 分野の名前の長さは回ごとに違う（「配列」は2文字、「クラス・オブジェクト」は10文字）ので、
 * 分野の数を決め打ちにするより、実際の長さで決めるほうが、どの回でも上限に収まりやすいからです。
 * 分野を1つにしても収まらないとき（ふつうは起きない）は、その形のまま返します。単体テストで、本物の全セットが上限に収まることを確かめています。
 *
 * @param p.title セットの名前（例：模擬試験 第1回）
 * @param p.summary セットの内訳
 * @param p.maxSubCategories 特徴の文に書く分野の数の上限（featureSubCategoryLimit）
 * @param p.guestOk ログインしなくても解けるセットか
 * @returns 説明文
 */
export function setPageDescription(p: {
  title: string;
  summary: SetSummary;
  maxSubCategories: number;
  guestOk: boolean;
}): string {
  const build = (subCategories: number) =>
    `基本情報技術者試験 科目Bの${p.title}。` +
    setFeatureText(p.summary, subCategories) +
    (p.guestOk ? "無料で、会員登録なしでも解けます。" : "ログインして無料で解けます。") +
    "全問に解説つき。";

  for (let n = p.maxSubCategories; n > 1; n--) {
    const text = build(n);
    if (text.length <= DESCRIPTION_MAX_LENGTH) return text;
  }
  return build(1);
}
