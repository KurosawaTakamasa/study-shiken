/*
  解答画面・結果画面と、サーバー側（Server Action）とのあいだでやり取りするデータの型です。
*/

import type { ExamMode, GradeResult } from "../../shared/grading";
import type { QuestionBody, QuestionKey } from "../../shared/types/question";

/** 解答画面に渡すセットの情報（正解・解説は含まない） */
export type ExamSetForClient = {
  id: string;
  title: string;
  mode: ExamMode;
  minutes: number;
  bodies: QuestionBody[]; // 出題順の問題本文
};

/**
 * 採点後に画面へ返す結果。
 * 正解・解説（keys）は、提出して採点が終わったあとにだけ返す（CLAUDE.md の「絶対に守るルール」1）。
 */
export type GuestResult = {
  setId: string;
  title: string;
  result: GradeResult;
  bodies: QuestionBody[]; // 「問題文を見る」で、解説と並べて表示するため
  keys: QuestionKey[]; //   出題順の正解・解説
  durationSec: number; //   かかった時間（秒）
  submittedAt: string; //   提出した日時（ISO 形式の文字列。例："2026-11-08T09:00:00.000Z"）
};
