/*
  ================================================================
  AWS AI プラクティショナー（apps/aif）の Lambda で共通に使う部品（MX-7 後半。2026-11-29）
  ================================================================
  ■ 問題は Lambda に同梱している
    AWS AI の問題（問題文・正解・解説）と回の組は、DB ではなく、apps/api/src/content/aif-pool.json から読みます。
    aif-pool.json は apps/aif/scripts/build-sets.ts が作るファイルで、出してよい問題（reviewed・published）だけが入っています
    （CLAUDE.md のルール6）。Lambda を組み立てるとき（esbuild）に、JSON の中身がプログラムに取り込まれます。
    DB に入れない理由は docs/spec/10-multi-exam.md 9-7（sandbox・dev・本番への投入が要らず、画面とずれないため）。

  ■ 正解はこのファイルから外に出さない
    toPublicQuestion は、画面に送ってよい項目（問題文・選択肢・正解の数など）だけを取り出します。
    正解（answer）・解説（explanation）は、採点のあと（submitAifAttempt）にだけ返します（CLAUDE.md のルール1）。
*/

import { GetCommand, QueryCommand, type QueryCommandOutput } from "@aws-sdk/lib-dynamodb";
import type { ExplBlock } from "@study-shiken/aif-core/explanation";
import type { AifSet } from "@study-shiken/aif-core/sets";
import type { HistoryRow } from "@study-shiken/aif-core/single";
import type { Label, PublicQuestion } from "@study-shiken/aif-core/types";

import { USER_ID_INDEX } from "../../../shared/account-deletion";
import { ddb, tableName } from "./db";
// 同梱するファイルは、Cloudflare 移行（CF-5）で API の Worker の置き場所に移した。移行が済むまでは Lambda もそこから読む
import poolJson from "../../../../api/src/content/aif-pool.json";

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

/**
 * 本人の AWS AI の解答の記録を、すべて読む（1問ずつのモードで、出す順番を決めるために使う）。
 * AifAnswerHistory の userId＋answeredAt の索引（GSI）で検索します。読む項目は、問題の ID・正誤・時刻・モードだけです
 * （モードは、マイページの「1問ずつの記録」で1問ずつの分だけを数えるため。2026-11-30。getAifMyStats も使う）。
 * Query は1回で読める量に上限（1MB）があるので、続きがなくなるまでくり返します（ページ送り）。
 *
 * @param sub 本人の sub
 * @returns 解答の記録
 */
export async function listOwnAifHistory(sub: string): Promise<HistoryRow[]> {
  const rows: HistoryRow[] = [];
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const res: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: tableName("TABLE_AIF_ANSWER_HISTORY"),
        IndexName: USER_ID_INDEX.AifAnswerHistory,
        KeyConditionExpression: "userId = :sub",
        ExpressionAttributeValues: { ":sub": sub },
        // MODE は DynamoDB の予約語なので、#mode と別名で書く（予約語をそのまま書くとエラーになる）
        ProjectionExpression: "questionId, correct, answeredAt, #mode",
        ExpressionAttributeNames: { "#mode": "mode" },
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) rows.push(item as HistoryRow);
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return rows;
}
