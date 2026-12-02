/*
  ================================================================
  AWS 認定 AI プラクティショナー（AWS AI）の問題と、本人の記録を読む（Cloudflare 移行の CF-5）
  ================================================================
  今の Lambda の部品 apps/fe/amplify/functions/_lib/aif.ts・aif-attempts.ts を、API の Worker に移したものです。
  問題を探す関数は今と同じ（同梱したファイルから読む）、記録を読む関数は DynamoDB から D1 に書き直しました。

  ■ 問題は Worker に同梱している
    AWS AI の問題（問題文・正解・解説）と回の組は、DB ではなく src/content/aif-pool.json から読みます。
    aif-pool.json は apps/aif/scripts/build-sets.ts（npm run content:build-sets）が作るファイルで、
    出してよい問題（reviewed・published）だけが入っています（CLAUDE.md のルール6）。
    Worker を組み立てるとき（Vite）に、JSON の中身がプログラムに取り込まれます。

  ■ 正解はこのファイルから外に出さない
    toPublicQuestion は、画面に送ってよい項目（問題文・選択肢・正解の数など）だけを取り出します。
    正解（answer）・解説（explanation）は、採点のあとにだけ返します（CLAUDE.md のルール1）。

  ■ 本人の記録だけを読む（CLAUDE.md ルール2）
    記録を読む関数は userId（ログインの印から取り出した本人の ID）を受け取り、WHERE userId = ? で絞ります。
    他人のセッションの ID を渡されても「ない」と答えます（あるかどうかも分からないようにするため）。
    表の形（真偽値は 0・1、answers・byDomain は JSON の文字列）は、ここで今の Lambda と同じ形に直して返します。
*/

import type { ExplBlock } from "@study-shiken/aif-core/explanation";
import type { AttemptRecord } from "@study-shiken/aif-core/my-stats";
import type { AifSet } from "@study-shiken/aif-core/sets";
import type { HistoryRow } from "@study-shiken/aif-core/single";
import type { Label, PublicQuestion } from "@study-shiken/aif-core/types";

import poolJson from "../content/aif-pool.json";
import { parseJson, toBool } from "./db";

/** 同梱した1問分（問題文と、正解・解説） */
export type AifPoolQuestion = PublicQuestion & {
  answer: Label[];
  explanation: string;
  expl?: ExplBlock[]; // 読みやすい形の解説（ある問題だけ。@study-shiken/aif-core/explanation）
  choiceNotes: [Label, string][];
};

/** 同梱したファイルの中身（型を付け直す。JSON の読み込みは、配列の中の文字を string としか見ないため） */
const pool = poolJson as unknown as { sets: AifSet[]; questions: Record<string, AifPoolQuestion> };

/**
 * 回を ID で探す。
 *
 * @param setId 回の ID（画面から届いた値。知らない ID なら null）
 * @returns 回。なければ null
 */
export function getAifSet(setId: unknown): AifSet | null {
  if (typeof setId !== "string") return null;
  return pool.sets.find((s) => s.id === setId) ?? null;
}

/**
 * すべての回の、ID・種類・分野・番号・名前（入口のマイページの「次にやること」で、まだ受けていない回を選ぶため）。
 * 問題の ID の一覧（questionIds）は返しません（使わないものは渡さない）。
 *
 * @returns 回の一覧（同梱したファイルの順）
 */
export function allAifSetRefs(): Pick<AifSet, "id" | "mode" | "domain" | "number" | "title">[] {
  return pool.sets.map((s) => ({ id: s.id, mode: s.mode, domain: s.domain, number: s.number, title: s.title }));
}

/**
 * 回の問題を、出す順に返す（正解・解説を含む。採点するときだけ使う）。
 *
 * @param set 回
 * @returns 問題の並び
 */
export function aifQuestionsOf(set: AifSet): AifPoolQuestion[] {
  return set.questionIds.map((id) => {
    const q = pool.questions[id];
    // 回の組を作るときに確かめているので、ここに来ることはないはず（来たら、同梱のファイルが壊れている）
    if (!q) throw new Error(`問題 ${id} が見つかりません`);
    return q;
  });
}

/**
 * 1問を ID で探す（1問ずつのモード・見直しで使う。正解・解説を含む）。
 *
 * @param id 問題の ID（画面から届いた値。知らない ID・形の違う値なら null）
 * @returns 問題。なければ null
 */
export function getAifQuestion(id: unknown): AifPoolQuestion | null {
  if (typeof id !== "string" || !Object.hasOwn(pool.questions, id)) return null;
  return pool.questions[id];
}

/** 出してよい問題すべて（ID の順。1問ずつのモードで、どの問題から出すかを決めるために使う） */
export function allAifQuestions(): AifPoolQuestion[] {
  return Object.values(pool.questions).sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * 画面に送ってよい項目だけを取り出す（正解・解説を入れない）。
 *
 * @param q 同梱した1問分
 * @returns 問題文・選択肢・分野・テーマ・正解の数
 */
export function toPublicQuestion(q: AifPoolQuestion): PublicQuestion {
  return { id: q.id, domain: q.domain, topic: q.topic, question: q.question, choices: q.choices, answerCount: q.answerCount };
}

/** D1 に保存した AWS AI のセッション（今の AifSessionItem と同じ形） */
export type AifSessionItem = {
  id: string;
  userId: string;
  setId: string;
  startedAt: string;
  minutes: number | null;
  deadline: string | null;
  answers: Record<string, unknown>;
  status: "in_progress" | "submitted";
};

/**
 * 本人のセッションを読む。ない・本人のものでないなら null（どちらも同じ答えにする）。
 *
 * @param db D1 のデータベース
 * @param sessionId セッションの ID（画面から届いた値）
 * @param userId 本人の ID
 */
export async function getOwnAifSession(db: D1Database, sessionId: unknown, userId: string): Promise<AifSessionItem | null> {
  if (typeof sessionId !== "string") return null;
  const row = await db
    .prepare("SELECT id, userId, setId, startedAt, minutes, deadline, answers, status FROM AifSession WHERE id = ? AND userId = ?")
    .bind(sessionId, userId)
    .first<Omit<AifSessionItem, "answers"> & { answers: string }>();
  if (!row) return null;
  return { ...row, minutes: row.minutes ?? null, deadline: row.deadline ?? null, answers: parseJson<Record<string, unknown>>(row.answers) ?? {} };
}

/**
 * 本人の AWS AI の解答の記録を、すべて読む（1問ずつのモードの出す順番・マイページの「1問ずつの記録」に使う）。
 * 読む項目は、問題の ID・正誤・時刻・モードだけです。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 */
export async function listOwnAifHistory(db: D1Database, userId: string): Promise<HistoryRow[]> {
  const { results } = await db
    .prepare("SELECT questionId, correct, answeredAt, mode FROM AifAnswerHistory WHERE userId = ?")
    .bind(userId)
    .all<{ questionId: string; correct: number; answeredAt: string; mode: string }>();
  return results.map((r) => ({ questionId: r.questionId, correct: toBool(r.correct) ?? false, answeredAt: r.answeredAt, mode: r.mode }));
}

/**
 * 本人の AWS AI の受験をすべて、新しい順に読む（AWS AI のマイページと、入口のマイページで使う）。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 */
export async function listOwnAifAttempts(db: D1Database, userId: string): Promise<AttemptRecord[]> {
  const { results } = await db
    .prepare(
      "SELECT id, setId, mode, correctCount, total, rate, durationSec, byDomain, submittedAt FROM AifAttempt WHERE userId = ? ORDER BY submittedAt DESC",
    )
    .bind(userId)
    .all<Omit<AttemptRecord, "byDomain"> & { byDomain: string }>();
  return results.map((r) => ({ ...r, byDomain: parseJson<AttemptRecord["byDomain"]>(r.byDomain) ?? [] }));
}
