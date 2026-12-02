/*
  ================================================================
  基本情報の、本人の記録（解答中のセッション・受験・解答の記録）を D1 で読み書きする（Cloudflare 移行の CF-4）
  ================================================================
  今の Lambda の部品 apps/fe/amplify/functions/_lib/db.ts のうち、ExamSession・Attempt・AnswerHistory を扱う関数を、
  D1 に書き直したものです。関数の名前と返す形は、今の Lambda と同じにしています。

  ■ 本人の記録だけを読む（CLAUDE.md ルール2）
    どの関数も userId（ログインの印から取り出した本人の ID）を受け取り、SQL の WHERE userId = ? で絞ります。
    画面から届いた userId は使いません。セッションのように id で1件読むときも、userId が本人と違えば「ない」と答えます
    （「他人のものです」と区別して答えると、その ID が存在することが分かってしまうため）。

  ■ 表の形と JavaScript の形の違い
    真偽値は 0・1、配列（answers・flags・byCategory）は JSON の文字列で入っています（migrations/0001_init.sql）。
    ここで、今の Lambda と同じ JavaScript の形に直して返します。
*/

import type { ExamMode } from "../../../fe/shared/grading";
import type { HistoryRow } from "../../../fe/shared/single-mode";
import type { Choice } from "../../../fe/shared/types/question";
import { parseJson, toBool } from "./db";

/** 解答中のセッション（今の ExamSessionItem と同じ形） */
export type ExamSessionItem = {
  id: string;
  userId: string;
  setId: string;
  mode: "mock" | "practice";
  startedAt: string;
  minutes: number | null;
  deadline: string | null;
  answers: (Choice | null)[];
  flags: boolean[];
  current: number;
  status: "in_progress" | "submitted";
};

/** 受験（Attempt）のうち、マイページで読む項目（今の AttemptItem と同じ形） */
export type AttemptItem = {
  id: string;
  setId: string;
  mode: ExamMode;
  correctCount: number;
  total: number;
  score?: number | null;
  durationSec: number;
  submittedAt: string;
};

/** 表から読んだセッションの行 */
type ExamSessionRow = Omit<ExamSessionItem, "answers" | "flags" | "current"> & {
  answers: string;
  flags: string;
  current: number | null;
};

/**
 * 本人の解答セッションを読む。見つからないときと、他人のセッションのときは、どちらも undefined。
 *
 * @param db D1 のデータベース
 * @param sessionId セッションの ID（画面から届いた値）
 * @param userId 本人の ID
 */
export async function getOwnSession(
  db: D1Database,
  sessionId: unknown,
  userId: string,
): Promise<ExamSessionItem | undefined> {
  if (typeof sessionId !== "string") return undefined;
  const row = await db
    .prepare(
      "SELECT id, userId, setId, mode, startedAt, minutes, deadline, answers, flags, current, status FROM ExamSession WHERE id = ? AND userId = ?",
    )
    .bind(sessionId, userId)
    .first<ExamSessionRow>();
  if (!row) return undefined;
  return {
    ...row,
    answers: parseJson<(Choice | null)[]>(row.answers) ?? [],
    flags: parseJson<boolean[]>(row.flags) ?? [],
    current: row.current ?? 0,
  };
}

/**
 * 本人の受験をすべて、新しい順に読む（マイページ・入口のマイページで使う）。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 */
export async function listOwnAttempts(db: D1Database, userId: string): Promise<AttemptItem[]> {
  const { results } = await db
    .prepare(
      "SELECT id, setId, mode, correctCount, total, score, durationSec, submittedAt FROM Attempt WHERE userId = ? ORDER BY submittedAt DESC",
    )
    .bind(userId)
    .all<AttemptItem>();
  return results;
}

/**
 * 本人の解答の記録をすべて読む（解き直し・1問ずつの出す順・学習日記・マイページで使う）。
 * 順番は決めない（今の DynamoDB の Query も、使う側で並べ直している）。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 */
export async function listHistory(db: D1Database, userId: string): Promise<HistoryRow[]> {
  const { results } = await db
    .prepare("SELECT id, questionId, correct, answeredAt, overcome, mode FROM AnswerHistory WHERE userId = ?")
    .bind(userId)
    .all<{ id: string; questionId: string; correct: number; answeredAt: string; overcome: number | null; mode: string }>();
  return results.map((r) => ({
    id: r.id,
    questionId: r.questionId,
    correct: toBool(r.correct) ?? false,
    answeredAt: r.answeredAt,
    overcome: toBool(r.overcome),
    mode: r.mode,
  }));
}

/**
 * 解答の記録を「克服済み」（overcome = 1）にする文を作る（実行は呼ぶ側。ほかの書き込みと batch にまとめられるように）。
 * 条件「userId が本人」を付けているのは、万一ほかの人の記録の id が混ざっても書き換えないため。
 *
 * @param db D1 のデータベース
 * @param ids 書き換える記録の id
 * @param userId 本人の ID
 * @param at 書き換えた時刻（ISO 8601）
 * @returns 実行前の SQL の文（ids が空なら空の配列）
 */
export function markOvercomeStatements(
  db: D1Database,
  ids: readonly string[],
  userId: string,
  at: string,
): D1PreparedStatement[] {
  return ids.map((id) =>
    db.prepare("UPDATE AnswerHistory SET overcome = 1, updatedAt = ? WHERE id = ? AND userId = ?").bind(at, id, userId),
  );
}
