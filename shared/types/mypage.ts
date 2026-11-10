/*
  ================================================================
  マイページ（M9）で、Lambda と画面のあいだでやり取りするデータの型
  ================================================================
  Lambda（getReview・getMyStats・updateMySettings）と画面の両方が、この型を使います。
  片方だけ形を変えると、型チェック（npm run build）でエラーになって気づけます。
*/

import type { ExamMode, GradeResult, CategoryStat } from "../grading";
import type { Countdown, WrongQuestion } from "../my-stats";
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

/**
 * Lambda getMyStats の返り値。
 * 有料会員でない人には、直近1回の受験だけを入れ、ほかは空にします（premium: false）。
 */
export type MyStats = {
  premium: boolean; //                                  今、有料会員か（サーバーで確かめたもの）
  attempts: AttemptRow[]; //                            受験の履歴（新しい順）。無料会員は直近1回だけ
  mockTrend: { attemptId: string; submittedAt: string; score: number; title: string }[]; // 模擬試験の得点（古い順）
  bySubCategory: CategoryStat<SubCategory>[]; //        細かい分野別の正答率（苦手な順）
  byDifficulty: CategoryStat<`${Difficulty}`>[]; //    難易度別の正答率（苦手な順）
  wrong: WrongQuestion[]; //                            間違えた問題（克服していないもの → 克服済み）
  answeredCount: number; //                             これまでに解いた問題の数（のべ）
};

/**
 * Lambda getReview の返り値（過去の受験の見直し）。
 *   full    … 提出したときと同じ結果（正解・解説つき）。結果画面（ResultScreen）でそのまま表示できる
 *   summary … 得点と正誤だけ（解説なし。無料会員の、有料セットの直近1回）
 * 見せられない受験（無料会員の、直近1回より前）は、Lambda がエラー（「有料会員になると…」）を返します。
 */
export type ReviewResponse =
  | {
      level: "full";
      attemptId: string;
      setId: string;
      title: string;
      late: boolean;
      result: GradeResult;
      bodies: QuestionBody[];
      keys: QuestionKey[];
      durationSec: number;
      submittedAt: string;
    }
  | {
      level: "summary";
      attempt: AttemptRow;
      questions: { no: number; questionId: string; chosen: string | null; correct: boolean }[];
    };

/** 本人の設定（UserSettings のうち、画面に出す項目） */
export type MySettings = {
  examDate: string | null; //  受験日 "YYYY-MM-DD"
  fontScale: number | null; // 問題文の文字の大きさ（%。80〜150 の10刻み）。保存していなければ null（M5）
};

/** カウントダウンの表示に使う型（shared/my-stats.ts の再エクスポート） */
export type { Countdown };
