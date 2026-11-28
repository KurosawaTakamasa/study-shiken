/*
  ================================================================
  ログインした人が呼ぶ API（共通のバックエンドの Lambda）をまとめたもの（MX-7 後半。2026-11-29）
  ================================================================
  基本情報のアプリのバックエンド（apps/fe/amplify）にある、AWS AI 用のカスタム操作を呼びます。
    startAifSession  … 回を始める（問題文だけが返る）
    saveAifSession   … 途中の解答を保存する
    submitAifAttempt … 提出する（サーバーで採点・保存し、正解・解説が返る）
    getAifMyStats    … マイページの成績
  どれもログインしている人だけが呼べます（AppSync の認可ルールと、Lambda の requireSub の2か所で確かめる）。
  ブラウザ側の部品（"use client"）からだけ使います。ゲストの出題・採点は src/app/actions.ts（サーバーアクション）です。

  ■ Schema の型
    generateClient<Schema>() ＝ スキーマ（apps/fe/amplify/data/resource.ts）の型に合わせて、API を呼ぶ道具を作る関数。
    型だけを読み込む（import type）ので、バックエンドのコードがブラウザに送られることはありません。

  ■ JSON の返り値
    カスタム操作の返り値は JSON（a.json）にしているので、文字列で届くことがあります。parseJson で直してから使います
    （基本情報の src/lib/api.ts と同じ）。
*/

import type { GradedSet } from "@study-shiken/aif-core/grading";
import type { AifMyStats } from "@study-shiken/aif-core/my-stats";
import type { AnswerMap } from "@study-shiken/aif-core/grading";
import type { PublicQuestion } from "@study-shiken/aif-core/types";
import { generateClient } from "aws-amplify/data";

import type { Schema } from "../../../fe/amplify/data/resource";

/*
  client は最初に使うときに1回だけ作る（ファイルを読み込んだ時点で作ると、Amplify.configure の前に作られることがあるため）
*/
let client: ReturnType<typeof generateClient<Schema>> | null = null;
const api = () => (client ??= generateClient<Schema>());

/** JSON の返り値を、オブジェクトに直す */
function parseJson<T>(data: unknown): T {
  return (typeof data === "string" ? JSON.parse(data) : data) as T;
}

/**
 * API の結果から、データを取り出す。エラーなら、Lambda が付けたメッセージで例外にする
 * （Lambda で throw new Error("…") したメッセージが、errors[0].message に入って届く）。
 */
function unwrap<T>(res: { data?: unknown; errors?: readonly { message: string }[] }): T {
  if (res.errors && res.errors.length > 0) throw new Error(res.errors[0].message);
  if (res.data === null || res.data === undefined) throw new Error("サーバーから結果が返りませんでした");
  return parseJson<T>(res.data);
}

/** 回を始めたときに返るもの */
export type StartedSession = {
  sessionId: string;
  startedAt: string;
  minutes: number | null;
  deadline: string | null; // 終了時刻（サーバーの時刻で決めたもの）。時間なしなら null
  questions: PublicQuestion[];
};

/** 提出したときに返るもの（採点の結果に、受験の ID などが付く） */
export type SubmittedAttempt = GradedSet & { attemptId: string; late: boolean; durationSec: number };

/** マイページの成績（連続学習日数つき） */
export type MyStatsWithStreak = AifMyStats & {
  streak: { current: number; longest: number; studiedToday: boolean; ifStudyToday: number };
};

/**
 * 回を始める（ログインした人）。
 *
 * @param setId 回の ID
 * @returns セッションの ID・時刻・問題文（正解・解説は入っていない）
 */
export async function startSession(setId: string): Promise<StartedSession> {
  return unwrap<StartedSession>(await api().mutations.startAifSession({ setId }, { authMode: "userPool" }));
}

/**
 * 途中の解答を保存する。
 *
 * @param sessionId セッションの ID
 * @param answers 今の解答
 */
export async function saveSession(sessionId: string, answers: AnswerMap): Promise<void> {
  unwrap(await api().mutations.saveAifSession({ sessionId, answers: JSON.stringify(answers) }, { authMode: "userPool" }));
}

/**
 * 提出する。サーバーが採点して保存し、正解・解説を返す。
 *
 * @param sessionId セッションの ID
 * @param answers 解答（ちょうど決められた数を選んだ問題だけ）
 */
export async function submitAttempt(sessionId: string, answers: AnswerMap): Promise<SubmittedAttempt> {
  return unwrap<SubmittedAttempt>(
    await api().mutations.submitAifAttempt({ sessionId, answers: JSON.stringify(answers) }, { authMode: "userPool" }),
  );
}

/** マイページの成績を読む */
export async function fetchMyStats(): Promise<MyStatsWithStreak> {
  return unwrap<MyStatsWithStreak>(await api().queries.getAifMyStats({ authMode: "userPool" }));
}
