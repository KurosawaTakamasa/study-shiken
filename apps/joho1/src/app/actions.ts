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

  ■ 1問ずつのモード（2026-11-30 開発者の依頼。/single）
    ・getSingleQuestions … 選んだ問題の「問題文だけ」を返す（一度に SINGLE_BATCH 問まで）。正解・解説は返さない
    ・gradeSingle        … 1問の解答を採点し、その1問の分だけ正解・解説を返す
    どの問題を出すかは、端末の中の記録（localStorage）で決めるので、ブラウザが問題の ID を送ってきます。
    そこで、届いた ID が「出してよい問題」（reviewed・published。src/lib/questions.server.ts の loadSingleCatalog）に
    入っているかを必ず確かめ、入っていない ID（確認前の問題など）は、問題文も返しません。
*/

import { gradeQuestion, gradeSet, parseAnswers, type GradedQuestion, type GradedSet } from "@study-shiken/joho1-core/grading";
import type { SetSection } from "@study-shiken/joho1-core/sets";
import { toPublic, type PublicQuestion } from "@study-shiken/joho1-core/types";

import { SINGLE_BATCH } from "@study-shiken/single-core/orders";
import { withLessonMovie } from "@study-shiken/ui/lesson-movie.server";

import { findSet, isSingleQuestion, loadBody, loadGradable, loadGradableOne, loadPublicQuestions } from "@/lib/questions.server";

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
  const graded = gradeSet(set.sections, questions, parseAnswers(answers, questions));
  // 動画解説の情報は、採点したこの応答にだけ足す（動画には正解が出るため）
  return { ok: true, ...graded, questions: graded.questions.map((q) => withLessonMovie("joho1", q)) };
}

/** 1問ずつのモードで受け取る問題 */
export type SingleQuestions = { ok: true; questions: PublicQuestion[] } | { ok: false; message: string };

/** 1問ずつのモードの採点の結果（correct ＝ 満点をとれたか。大問は、すべての採点の単位が合ったときだけ正解とする） */
export type GradedSingle = { ok: true; graded: GradedQuestion; correct: boolean } | { ok: false; message: string };

/**
 * 1問ずつのモード：選んだ問題の問題文だけを返す（正解・解説は返さない）。
 *
 * @param ids 問題の ID の並び（画面から届いた値。信用せずに確かめる。SINGLE_BATCH 問まで）
 * @returns 問題文の並び（届いた順）。出してよくない ID が1つでもあれば ok: false
 */
export async function getSingleQuestions(ids: unknown): Promise<SingleQuestions> {
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > SINGLE_BATCH || !ids.every(isSingleQuestion)) {
    return { ok: false, message: "問題が見つかりません。" };
  }
  return { ok: true, questions: ids.map((id) => toPublic(loadBody(id))) };
}

/**
 * 1問ずつのモード：1問の解答を採点する（保存しない。記録は画面の側で端末の中に残す）。
 *
 * @param id 問題の ID（画面から届いた値。出してよい問題かを確かめる）
 * @param answers 空欄の記号 → マークした値（信用せずに形を確かめる。選べない値は捨てて、マークなしとして採点する）
 * @returns その1問の正誤・正解・解説
 */
export async function gradeSingle(id: unknown, answers: unknown): Promise<GradedSingle> {
  if (!isSingleQuestion(id)) return { ok: false, message: "問題が見つかりません。" };
  const q = loadGradableOne(id);
  const parsed = parseAnswers({ [id]: answers }, [q]);
  const graded = gradeQuestion(q, parsed[id] ?? {});
  return { ok: true, graded: withLessonMovie("joho1", graded), correct: graded.items.every((i) => i.correct) };
}
