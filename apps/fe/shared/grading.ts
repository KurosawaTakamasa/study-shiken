/*
  ================================================================
  採点と得点の計算
  ================================================================
  解答と正解を照らし合わせて、正解数・得点・合格ライン・分野別の成績を計算します。
  仕様は docs/spec/03-features.md の 2-3 です。

  画面（M1 の Server Action）と Lambda（M2 以降）の両方から使うので、shared/ に置いています。
  ファイルや DB には触れない純粋な関数なので、grading.test.ts で単体テストしています。

  得点の決まり：
    模擬試験（mock） … 1問50点×20問＝1000点満点。600点以上で「合格ライン到達」
    練習（practice）  … 「正解数／問題数」だけを表示し、点数にはしない
  本番の試験は IRT（項目応答理論：問題の難しさなどを考えて点数を決める方法）で採点されるので、
  ここで出す点数はあくまで目安です（画面に注記を出す）。
*/

import type { Category, Choice, SubCategory } from "./types/question";

/** 出題モード：mock＝模擬試験、practice＝練習 */
export type ExamMode = "mock" | "practice";

/** 点数の付け方。配点を変えたくなったら、ここ（SCORING_RULES）を直す */
export type ScoringRule =
  | { kind: "points"; maxScore: number; passLine: number } // 満点を問題数で割って1問の配点にする
  | { kind: "count" }; //                                   点数にせず、正解数だけを出す

/** モードごとの点数の付け方 */
export const SCORING_RULES: Record<ExamMode, ScoringRule> = {
  mock: { kind: "points", maxScore: 1000, passLine: 600 },
  practice: { kind: "count" },
};

/** 採点に必要な、1問分の情報（本文と正解から、必要なものだけを取り出したもの） */
export type GradingItem = {
  questionId: string;
  category: Category;
  subCategory: SubCategory;
  answer: Choice; // 正解
};

/** 1問分の採点結果 */
export type GradedQuestion = {
  no: number; //              問題番号（1から）
  questionId: string;
  category: Category;
  subCategory: SubCategory;
  chosen: Choice | null; //   選んだ答え（未解答なら null）
  answer: Choice; //          正解
  correct: boolean;
};

/** 分野ごとの成績 */
export type CategoryStat<K extends string> = {
  key: K;
  total: number;
  correct: number;
  rate: number; // 正答率（0〜1）
};

/** 採点結果の全体 */
export type GradeResult = {
  mode: ExamMode;
  total: number; //          問題数
  correctCount: number; //   正解数
  score: number | null; //   得点（練習のように点数にしないときは null）
  maxScore: number | null;
  passLine: number | null;
  passed: boolean | null; // 合格ラインに届いたか
  pointsToPass: number | null; // 合格ラインまであと何点か（届いていれば 0）
  questions: GradedQuestion[];
  byCategory: CategoryStat<Category>[];
  bySubCategory: CategoryStat<SubCategory>[];
};

/**
 * 解答を採点する。
 *
 * @param items 採点する問題（出題順）。正解を含むので、サーバー側だけで作る
 * @param answers 選んだ答え（出題順。未解答は null）。items と同じ長さであること
 * @param mode 出題モード（点数の付け方が変わる）
 * @returns 採点結果
 */
export function grade(items: GradingItem[], answers: (Choice | null)[], mode: ExamMode): GradeResult {
  if (items.length !== answers.length) {
    // 長さが違うのは、呼び出し側の誤り（または改ざん）。黙ってずれたまま採点しないように止める
    throw new Error(`問題数（${items.length}）と解答の数（${answers.length}）が違います`);
  }

  const questions: GradedQuestion[] = items.map((item, i) => ({
    no: i + 1,
    questionId: item.questionId,
    category: item.category,
    subCategory: item.subCategory,
    chosen: answers[i],
    answer: item.answer,
    correct: answers[i] === item.answer,
  }));

  const correctCount = questions.filter((q) => q.correct).length;
  const rule = SCORING_RULES[mode];

  let score: number | null = null;
  let maxScore: number | null = null;
  let passLine: number | null = null;
  if (rule.kind === "points") {
    maxScore = rule.maxScore;
    passLine = rule.passLine;
    // 1問の配点 × 正解数。割り切れない問題数でも満点がずれないよう、最後に四捨五入する
    score = Math.round((rule.maxScore * correctCount) / items.length);
  }

  return {
    mode,
    total: items.length,
    correctCount,
    score,
    maxScore,
    passLine,
    passed: score !== null && passLine !== null ? score >= passLine : null,
    pointsToPass: score !== null && passLine !== null ? Math.max(0, passLine - score) : null,
    questions,
    byCategory: tally(questions, (q) => q.category),
    bySubCategory: tally(questions, (q) => q.subCategory),
  };
}

/**
 * 分野ごとに、問題数・正解数・正答率を数える。
 * 出てきた順に並べる（模擬試験なら アルゴリズム → セキュリティ の順になる）。
 *
 * @param questions 採点結果
 * @param keyOf 1問から「何で分けるか」を取り出す関数（分野や細かい分野）
 */
function tally<K extends string>(
  questions: GradedQuestion[],
  keyOf: (q: GradedQuestion) => K,
): CategoryStat<K>[] {
  const stats = new Map<K, { total: number; correct: number }>();
  for (const q of questions) {
    const key = keyOf(q);
    const s = stats.get(key) ?? { total: 0, correct: 0 };
    s.total += 1;
    if (q.correct) s.correct += 1;
    stats.set(key, s);
  }
  return [...stats].map(([key, s]) => ({ key, ...s, rate: s.correct / s.total }));
}
