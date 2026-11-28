/*
  ================================================================
  AWS AI プラクティショナー（apps/aif）の Lambda で共通に使う部品（MX-7 後半。2026-11-29）
  ================================================================
  ■ 問題は Lambda に同梱している
    AWS AI の問題（問題文・正解・解説）と回の組は、DB ではなく、このフォルダの aif-pool.json から読みます。
    aif-pool.json は apps/aif/scripts/build-sets.ts が作るファイルで、出してよい問題（reviewed・published）だけが入っています
    （CLAUDE.md のルール6）。Lambda を組み立てるとき（esbuild）に、JSON の中身がプログラムに取り込まれます。
    DB に入れない理由は docs/spec/10-multi-exam.md 9-7（sandbox・dev・本番への投入が要らず、画面とずれないため）。

  ■ 正解はこのファイルから外に出さない
    toPublicQuestion は、画面に送ってよい項目（問題文・選択肢・正解の数など）だけを取り出します。
    正解（answer）・解説（explanation）は、採点のあと（submitAifAttempt）にだけ返します（CLAUDE.md のルール1）。
*/

import { GetCommand } from "@aws-sdk/lib-dynamodb";
import type { AifSet } from "@study-shiken/aif-core/sets";
import type { Label, PublicQuestion } from "@study-shiken/aif-core/types";

import { ddb, tableName } from "./db";
import poolJson from "./aif-pool.json";

/** 同梱した1問分（問題文と、正解・解説） */
export type AifPoolQuestion = PublicQuestion & {
  answer: Label[];
  explanation: string;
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
 * 画面に送ってよい項目だけを取り出す（正解・解説を入れない）。
 *
 * @param q 同梱した1問分
 * @returns 問題文・選択肢・分野・テーマ・正解の数
 */
export function toPublicQuestion(q: AifPoolQuestion): PublicQuestion {
  return { id: q.id, domain: q.domain, topic: q.topic, question: q.question, choices: q.choices, answerCount: q.answerCount };
}

/** DB に保存した AWS AI のセッション */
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
 * 本人のセッションを読む。ほかの人のセッションの ID を送られても、本人のものでなければ null を返す
 * （「見つからない」と同じ扱いにして、他人のセッションがあるかどうかも分からないようにする）。
 *
 * @param sessionId セッションの ID
 * @param sub 本人の sub
 * @returns セッション。ない・本人のものでないなら null
 */
export async function getOwnAifSession(sessionId: string, sub: string): Promise<AifSessionItem | null> {
  const res = await ddb.send(new GetCommand({ TableName: tableName("TABLE_AIF_SESSION"), Key: { id: sessionId } }));
  const item = res.Item as AifSessionItem | undefined;
  if (!item || item.userId !== sub) return null;
  return { ...item, minutes: item.minutes ?? null, deadline: item.deadline ?? null };
}
