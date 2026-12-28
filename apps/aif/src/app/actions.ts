"use server";
/*
  ================================================================
  サーバーアクション：ゲスト（ログインしない人）の出題と採点
  ================================================================
  "use server" ＝ このファイルの関数を「サーバーで動く関数（サーバーアクション）」にする印です。
  ブラウザの部品からふつうの関数のように呼べますが、実際の処理はサーバーで動き、結果だけがブラウザに届きます。

  ■ だれが使うか
    ログインしない人（ゲスト）だけです。結果は保存しません。
    ログインしている人は、API の Worker の操作（startAifSession・submitAifAttempt）で解き、結果が記録に残ります（src/lib/aif-backend.ts）。

  ■ ゲストが解ける回だけ（packages/aif-core/src/guest-access.ts）
    模擬試験の第1回と、分野別の練習の各分野の第1回だけです。サーバーアクションは、だれでも好きな値で呼べる
    「公開の入口」なので、画面でボタンを隠すだけでなく、ここで必ず確かめます（CLAUDE.md の「絶対に守るルール」2）。

  ■ なぜサーバーで採点するのか（セキュリティ）
    正解と解説（key）はサーバーだけが読みます（CLAUDE.md の「絶対に守るルール」1）。
    ・startGuestExam … その回の「問題文だけ」を返す。正解・解説は返さない
    ・submitGuestExam … 届いた解答を key と照らして採点し、そのあとで初めて正解・解説を返す
    採点する問題は、画面から ID の一覧を受け取らず、回の ID から決めます（好きな問題の正解を聞き出せないように）。
    届いた値（回の ID・解答）は信用せず、形と中身を必ず確かめます（Next.js のドキュメント use-server の Security considerations）。
*/

import { gradeSet, parseAnswerMap, type GradedSet } from "@study-shiken/aif-core/grading";
import { canGuestTake, GUEST_LOGIN_REQUIRED_MESSAGE } from "@study-shiken/aif-core/guest-access";
import type { PublicQuestion } from "@study-shiken/aif-core/types";
import { withLessonMovies } from "@study-shiken/ui/lesson-movie.server";

import { findSet, loadBody, loadKey } from "@/lib/questions.server";

/** 始めた回（画面に返すもの） */
export type StartedExam =
  | { ok: true; minutes: number | null; questions: PublicQuestion[] }
  | { ok: false; message: string; needsLogin?: boolean };

/** 採点の結果 */
export type GradedExam = ({ ok: true } & GradedSet) | { ok: false; message: string; needsLogin?: boolean };

/**
 * ゲストが回を始める（問題文だけを返す）。
 *
 * @param setId 回の ID（画面から届いた値。信用せずに確かめる）
 * @returns 問題文の並びと制限時間。ゲストの範囲の外なら ok: false（needsLogin: true）
 */
export async function startGuestExam(setId: unknown): Promise<StartedExam> {
  const set = findSet(setId);
  if (!set) return { ok: false, message: "回が見つかりません。" };
  if (!canGuestTake(set)) return { ok: false, message: GUEST_LOGIN_REQUIRED_MESSAGE, needsLogin: true };

  const questions = set.questionIds.map((id) => {
    const b = loadBody(id);
    // 画面に送るのは、表示に要る項目だけ（状態・難易度・正解は送らない）
    return { id: b.id, domain: b.domain, topic: b.topic, question: b.question, choices: b.choices, answerCount: b.answerCount };
  });
  return { ok: true, minutes: set.minutes, questions };
}

/**
 * ゲストの解答を採点する（保存しない）。
 *
 * @param setId 回の ID
 * @param answers 問題の ID → 選んだ記号の並び（信用せずに形を確かめる）
 * @returns 正答率・分野別の成績・問題ごとの正誤と解説
 */
export async function submitGuestExam(setId: unknown, answers: unknown): Promise<GradedExam> {
  const set = findSet(setId);
  if (!set) return { ok: false, message: "回が見つかりません。" };
  if (!canGuestTake(set)) return { ok: false, message: GUEST_LOGIN_REQUIRED_MESSAGE, needsLogin: true };

  const questions = set.questionIds.map((id) => {
    const body = loadBody(id);
    const key = loadKey(id);
    return {
      id,
      domain: body.domain,
      choiceCount: body.choices.length,
      answer: key.answer,
      explanation: key.explanation,
      expl: key.expl, // 読みやすい形の解説（ある問題だけ）
      choiceNotes: key.choiceNotes,
    };
  });
  const parsed = parseAnswerMap(answers, questions);
  return { ok: true, ...withLessonMovies("aif", gradeSet(questions, parsed)) };
}
