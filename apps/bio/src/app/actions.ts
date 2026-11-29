"use server";
/*
  ================================================================
  サーバーアクション：出題と採点（ゲストだけのアプリ）
  ================================================================
  "use server" ＝ このファイルの関数を「サーバーで動く関数（サーバーアクション）」にする印です。
  ブラウザの部品からふつうの関数のように呼べますが、実際の処理はサーバーで動き、結果だけがブラウザに届きます。

  ■ だれが使うか
    このアプリはログインなしで使う形です（2026-11-29 の開発者の決定「ゲストだけで公開」。docs/spec/11-biology.md 0章）。
    すべての回をだれでも解けます。結果はサーバーに保存しません（記録は、画面の側でその端末の中にだけ残す。src/lib/history.ts）。
    高校生（16歳未満を含む）の個人情報を集めないためです（11-biology.md 7章の案A）。

  ■ なぜサーバーで採点するのか（セキュリティ）
    正解と解説（key）はサーバーだけが読みます（CLAUDE.md の「絶対に守るルール」1）。
    ・startExam  … その回の「問題文だけ」を返す。正解・解説は返さない
    ・submitExam … 届いた解答を key と照らして採点し、そのあとで初めて正解・解説を返す
    採点する問題は、画面から ID の一覧を受け取らず、回の ID から決めます（好きな問題の正解を聞き出せないように）。
    届いた値（回の ID・解答）は信用せず、形と中身を必ず確かめます（Next.js のドキュメント use-server の Security considerations）。
*/

import { gradeSet, parseAnswers, type GradedSet } from "@study-shiken/bio-core/grading";
import { setQuestionIds, type BioSet } from "@study-shiken/bio-core/sets";
import type { PublicQuestion, QuestionBody } from "@study-shiken/bio-core/types";

import { findSet, loadBody, loadKey } from "@/lib/questions.server";

/** 画面に送る回の情報（並び・名前・時間。正解は含まない） */
export type SetView = Pick<BioSet, "id" | "mode" | "title" | "minutes" | "sections" | "maxPoints" | "markCount" | "preview">;

/** 始めた回（画面に返すもの） */
export type StartedExam = { ok: true; set: SetView; questions: PublicQuestion[] } | { ok: false; message: string };

/** 採点の結果 */
export type GradedExam = ({ ok: true } & GradedSet) | { ok: false; message: string };

/** 回が見つからないときの文（知らない ID・公開のときの見本の回） */
const NOT_FOUND = "回が見つかりません。";

/**
 * 問題文から、画面に送る項目だけを取り出す（状態〈status〉は送らない。サーバーから返す値は、画面が必要なものだけにする）。
 *
 * @param b 問題文
 */
function toPublic(b: QuestionBody): PublicQuestion {
  return {
    id: b.id,
    exam: b.exam,
    subject: b.subject,
    field: b.field,
    lec: b.lec,
    style: b.style,
    topic: b.topic,
    lead: b.lead,
    parts: b.parts,
    fictional: b.fictional,
  };
}

/**
 * 回を始める（問題文だけを返す）。
 *
 * @param setId 回の ID（画面から届いた値。信用せずに確かめる）
 * @returns 回の並びと問題文。知らない回なら ok: false
 */
export async function startExam(setId: unknown): Promise<StartedExam> {
  const set = findSet(setId);
  if (!set) return { ok: false, message: NOT_FOUND };
  const questions = setQuestionIds(set).map((id) => toPublic(loadBody(id)));
  const { id, mode, title, minutes, sections, maxPoints, markCount, preview } = set;
  return { ok: true, set: { id, mode, title, minutes, sections, maxPoints, markCount, preview }, questions };
}

/**
 * 解答を採点する（保存しない）。
 *
 * @param setId 回の ID
 * @param answers 解答番号の鍵 → 選んだ選択肢の番号（信用せずに形を確かめる）
 * @returns 得点・正答率・分野別・問う力別の点と、問題ごとの正誤・正解・解説
 */
export async function submitExam(setId: unknown, answers: unknown): Promise<GradedExam> {
  const set = findSet(setId);
  if (!set) return { ok: false, message: NOT_FOUND };
  const questions = setQuestionIds(set).map((id) => {
    const body = loadBody(id);
    return { id, field: body.field, parts: body.parts, keys: loadKey(id).parts };
  });
  const parsed = parseAnswers(answers, questions);
  return { ok: true, ...gradeSet(questions, parsed) };
}
