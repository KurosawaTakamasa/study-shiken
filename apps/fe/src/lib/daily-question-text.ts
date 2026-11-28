/*
  ================================================================
  今日のおすすめ問題（M11）の画面に出す文
  ================================================================
  トップページのカード（DailyQuestionCard）と、/daily の画面（DailyScreen）で同じ文を出すので、
  文を作る関数をここにまとめています（片方だけ直して、言い方が食い違わないように）。
  画面に触れない純粋な関数なので、daily-question-text.test.ts で単体テストしています。
*/

import { DAILY_MIN_HISTORY, type DailyQuestionResponse } from "../../shared/daily-question";
import { CATEGORY_LABELS, DIFFICULTY_LABELS, SUB_CATEGORY_LABELS } from "@/types/question";

/**
 * どうやって選んだかの説明。
 *
 * @param res getDailyQuestion の結果
 * @param signedIn ログインしているか（範囲から選んだとき、ゲストとログインした人で案内を変える）
 * @returns 例：「苦手な分野「再帰」から選びました。」
 */
export function dailyReasonText(res: Pick<DailyQuestionResponse, "reason" | "subCategory">, signedIn: boolean): string {
  if (res.reason === "weak" && res.subCategory) {
    return `正答率が低い分野「${SUB_CATEGORY_LABELS[res.subCategory]}」から選びました。`;
  }
  return signedIn
    ? `模擬試験 第1〜3回の問題から、日替わりで選びました。${DAILY_MIN_HISTORY}問以上解くと、苦手な分野から選びます。`
    : "模擬試験 第1〜3回の問題から、日替わりで選びました。ログインして解き進めると、苦手な分野から選びます。";
}

/**
 * 問題の分類の1行。
 *
 * @param res getDailyQuestion の結果
 * @returns 例：「アルゴリズム・プログラミング・再帰・基礎」
 */
export function dailyMetaText(res: Pick<DailyQuestionResponse, "question">): string {
  const q = res.question;
  return `${CATEGORY_LABELS[q.category]}・${SUB_CATEGORY_LABELS[q.subCategory]}・${DIFFICULTY_LABELS[q.difficulty]}`;
}

/**
 * 今日すでに解いたときの1行。解いていなければ null。
 *
 * @param res getDailyQuestion の結果
 * @returns 例：「今日は解きました（正解）」
 */
export function dailyTodayText(res: Pick<DailyQuestionResponse, "todayResult">): string | null {
  if (!res.todayResult) return null;
  return `今日は解きました（${res.todayResult.correct ? "正解" : "不正解"}）`;
}
