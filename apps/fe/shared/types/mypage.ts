/*
  ================================================================
  マイページ（M9）で、Lambda と画面のあいだでやり取りするデータの型
  ================================================================
  Lambda（getReview・getMyStats・updateMySettings）と画面の両方が、この型を使います。
  片方だけ形を変えると、型チェック（npm run build）でエラーになって気づけます。
*/

import type { ExamMode, GradeResult, CategoryStat } from "../grading";
import type { Countdown, WrongQuestion } from "../my-stats";
import type { SingleStats } from "../single-stats";
import type { Difficulty, QuestionBody, QuestionKey, SubCategory } from "./question";

/** 受験1回分の記録（Attempt のうち、画面に出す項目） */
export type AttemptRow = {
  attemptId: string;
  setId: string;
  title: string; //          セット名（例："模擬試験 第2回"）。セットがなくなっていれば setId
  mode: ExamMode;
  correctCount: number;
  total: number;
  score: number | null; //   模擬試験の得点（練習は null）
  durationSec: number;
  submittedAt: string; //    ISO 形式
};

/** Lambda getMyStats の返り値 */
export type MyStats = {
  attempts: AttemptRow[]; //                            受験の履歴（新しい順）
  mockTrend: { attemptId: string; submittedAt: string; score: number; title: string }[]; // 模擬試験の得点（古い順）
  bySubCategory: CategoryStat<SubCategory>[]; //        細かい分野別の正答率（苦手な順）
  byDifficulty: CategoryStat<`${Difficulty}`>[]; //    難易度別の正答率（苦手な順）
  wrong: WrongQuestion[]; //                            間違えた問題（克服していないもの → 克服済み）
  answeredCount: number; //                             これまでに解いた問題の数（のべ）
  single: SingleStats; //                               1問ずつの記録（1問ずつモードの解答だけ。2026-11-30。shared/single-stats.ts）
};

/**
 * Lambda getReview の返り値（過去の受験の見直し）。
 * 提出したときと同じ結果（正解・解説つき）で、結果画面（ResultScreen）でそのまま表示できる形です。
 */
export type ReviewResponse = {
  level: "full"; // 以前は、得点と正誤だけの "summary" もあった（有料プランをやめたのでなくした）
  attemptId: string;
  setId: string;
  title: string;
  late: boolean;
  result: GradeResult;
  bodies: QuestionBody[];
  keys: QuestionKey[];
  durationSec: number;
  submittedAt: string;
};

/** 本人の設定（UserSettings のうち、画面に出す項目） */
export type MySettings = {
  examDate: string | null; //  受験日 "YYYY-MM-DD"
  fontScale: number | null; // 問題文の文字の大きさ（%。80〜150 の10刻み）。保存していなければ null（M5）
};

/** カウントダウンの表示に使う型（shared/my-stats.ts の再エクスポート） */
export type { Countdown };
