"use server";
/*
  ================================================================
  サーバーアクション：出題と採点（情報Ⅰのアプリは、だれでもゲストとして解く）
  ================================================================
  "use server" ＝ このファイルの関数を「サーバーで動く関数（サーバーアクション）」にする印です。
  ブラウザの部品からふつうの関数のように呼べますが、実際の処理はサーバーで動き、結果だけがブラウザに届きます。

  ■ ゲストだけで公開（docs/spec/12-joho1.md 0章。2026-11-29 開発者の決定）
    ログインはなく、すべての回をだれでも解けます。結果はサーバーに保存しません
    （記録は、ブラウザの中〈localStorage〉にだけ残す。src/lib/guest-records.ts）。
    やり方は、AWS AI のアプリのゲストの採点（apps/aif/src/app/actions.ts）と同じです。

  ■ なぜサーバーで採点するのか（セキュリティ）
    正解と解説（key）はサーバーだけが読みます（CLAUDE.md の「絶対に守るルール」1）。
    ・startExam  … その回の「問題文だけ」を返す。正解・解説は返さない
    ・submitExam … 届いた解答を key と照らして採点し、そのあとで初めて正解・解説を返す
    採点する問題は、画面から ID の一覧を受け取らず、回の ID から決めます（好きな問題の正解を聞き出せないように）。
    届いた値（回の ID・解答）は信用せず、形と中身を必ず確かめます（Next.js のドキュメント use-server の Security considerations）。
*/

import { gradeSet, parseAnswers, type GradedSet } from "@study-shiken/joho1-core/grading";
import type { SetSection } from "@study-shiken/joho1-core/sets";
import type { PublicQuestion } from "@study-shiken/joho1-core/types";

import { findSet, loadGradable, loadPublicQuestions } from "@/lib/questions.server";

/** 始めた回（画面に返すもの） */
export type StartedExam =
  | { ok: true; minutes: number | null; sections: SetSection[]; questions: PublicQuestion[] }
  | { ok: false; message: string };

/** 採点の結果 */
export type GradedExam = ({ ok: true } & GradedSet) | { ok: false; message: string };

/**
 * 回を始める（問題文だけを返す）。
 *
 * @param setId 回の ID（画面から届いた値。信用せずに確かめる）
 * @returns 問題文の並び・回の区切り・制限時間
 */
export async function startExam(setId: unknown): Promise<StartedExam> {
  const set = findSet(setId);
  if (!set) return { ok: false, message: "回が見つかりません。" };
  return { ok: true, minutes: set.minutes, sections: set.sections, questions: loadPublicQuestions(set) };
}

/**
 * 解答を採点する（保存しない）。
 *
 * @param setId 回の ID
 * @param answers 問題の ID → { 空欄の記号 → マークした値 }（信用せずに形を確かめる）
 * @returns 得点・区切りごと・分野ごとの得点と、問題ごとの正誤・解説
 */
export async function submitExam(setId: unknown, answers: unknown): Promise<GradedExam> {
  const set = findSet(setId);
  if (!set) return { ok: false, message: "回が見つかりません。" };
  const questions = loadGradable(set);
  return { ok: true, ...gradeSet(set.sections, questions, parseAnswers(answers, questions)) };
}
