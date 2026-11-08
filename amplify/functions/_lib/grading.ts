/*
  ================================================================
  採点の組み立て（Lambda で共通）
  ================================================================
  問題本文（分野）と正解（QuestionKey の answer）を組み合わせて、shared/grading.ts の grade で採点します。
  採点そのものの計算（得点・合格ライン・分野別）は shared/grading.ts にあり、単体テスト済みです。
*/

import { grade, type ExamMode, type GradeResult } from "../../../shared/grading";
import type { Choice, QuestionBody, QuestionKey } from "../../../shared/types/question";

/**
 * セットの解答を採点する。
 *
 * @param mode 採点の仕方（模擬試験は1000点換算、練習は正解数）
 * @param bodies 問題本文（出題順）
 * @param keys 正解・解説（出題順。bodies と同じ順）
 * @param answers 解答（出題順。形は確かめ済みのもの）
 * @returns 採点結果
 */
export function gradeSet(
  mode: ExamMode,
  bodies: QuestionBody[],
  keys: QuestionKey[],
  answers: (Choice | null)[],
): GradeResult {
  const items = bodies.map((b, i) => {
    // 本文と正解の順番がずれていたら、まちがった正解で採点してしまうので、ここで止める
    if (keys[i].id !== b.id) throw new Error(`問${i + 1} の本文と正解が対応していません`);
    return { questionId: b.id, category: b.category, subCategory: b.subCategory, answer: keys[i].answer };
  });
  return grade(items, answers, mode);
}
