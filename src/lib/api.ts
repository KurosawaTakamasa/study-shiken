/*
  ================================================================
  画面から呼ぶ API（Lambda で作ったカスタム操作）をまとめたもの
  ================================================================
  amplify/data/resource.ts で定義した getSet・startSession などを、画面から呼ぶための関数です。
  ブラウザ側の部品（"use client"）からだけ使います。

  ■ だれとして呼ぶか（authMode）
    ログインしている人 … userPool（Cognito のログイン情報を付けて呼ぶ）
    ゲスト            … identityPool（ゲスト用の一時的な権限で呼ぶ）
    どちらで呼んでも、本当に使ってよいかは Lambda が判断します。

  ■ JSON の返り値
    カスタム操作の返り値は JSON（a.json）にしているので、文字列で届くことがあります。
    parseJson で、文字列ならオブジェクトに直してから使います。
*/

import { fetchAuthSession } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";

import type { Schema } from "../../amplify/data/resource";
import type { Choice } from "../../shared/types/question";
import type { AttemptResult, ExamSetForClient, GuestResult } from "@/types/exam";

/*
  generateClient ＝ スキーマ（Schema）の型に合わせて、API を呼ぶための道具を作る関数。
  client.queries.getSet(...) のように、型の付いた形で呼べるようになります。
*/
const client = generateClient<Schema>();

type AuthMode = "userPool" | "identityPool";

/** 今ログインしているか（ログイン情報＝ID トークンがあるか） */
export async function isSignedIn(): Promise<boolean> {
  try {
    const session = await fetchAuthSession();
    return !!session.tokens?.idToken;
  } catch {
    return false;
  }
}

/** ログインしていれば userPool、していなければ identityPool */
async function currentAuthMode(): Promise<AuthMode> {
  return (await isSignedIn()) ? "userPool" : "identityPool";
}

/** JSON の返り値を、オブジェクトに直す */
function parseJson<T>(data: unknown): T {
  return (typeof data === "string" ? JSON.parse(data) : data) as T;
}

/**
 * API の結果から、データを取り出す。エラーなら、Lambda が付けたメッセージで例外にする。
 * （Lambda で throw new Error("…") したメッセージが、errors[0].message に入って届く）
 */
function unwrap<T>(res: { data?: unknown; errors?: { message: string }[] }): T {
  if (res.errors && res.errors.length > 0) throw new Error(res.errors[0].message);
  if (res.data === null || res.data === undefined) throw new Error("サーバーから結果が返りませんでした");
  return parseJson<T>(res.data);
}

/** セットの問題本文を受け取る（正解・解説は含まない） */
export async function fetchSet(setId: string): Promise<ExamSetForClient> {
  const res = await client.queries.getSet({ setId }, { authMode: await currentAuthMode() });
  return unwrap<ExamSetForClient>(res);
}

/** ゲストの採点（無料セットのみ） */
export async function submitGuest(setId: string, answers: (Choice | null)[], durationSec: number): Promise<GuestResult> {
  const res = await client.mutations.submitGuestAttempt(
    { setId, answers: JSON.stringify(answers), durationSec },
    { authMode: await currentAuthMode() },
  );
  return unwrap<GuestResult>(res);
}

/** startSession の返り値 */
export type StartedSession = {
  sessionId: string;
  setId: string;
  title: string;
  mode: "mock" | "practice";
  startedAt: string;
  minutes: number | null;
  deadline: string | null;
};

/** ログインユーザーの解答セッションを始める（終了時刻はサーバーが決める） */
export async function startUserSession(setId: string, minutes: number | null): Promise<StartedSession> {
  const res = await client.mutations.startSession({ setId, minutes }, { authMode: "userPool" });
  return unwrap<StartedSession>(res);
}

/** 解答中のセッション（サーバーに保存されているもの） */
export type ServerSession = {
  id: string;
  setId: string;
  startedAt: string;
  deadline: string | null;
  answers: (Choice | null)[];
  flags: boolean[];
  current: number;
  status: "in_progress" | "submitted";
};

/**
 * 本人の解答セッションを読む。なければ null。
 * ExamSession は「本人だけが読める」認可ルールなので、他人のセッションIDを指定しても読めない。
 */
export async function getUserSession(sessionId: string): Promise<ServerSession | null> {
  const res = await client.models.ExamSession.get({ id: sessionId }, { authMode: "userPool" });
  const s = res.data;
  if (!s) return null;
  return {
    id: s.id,
    setId: s.setId,
    startedAt: s.startedAt,
    deadline: s.deadline ?? null,
    answers: parseJson<(Choice | null)[]>(s.answers),
    flags: parseJson<boolean[]>(s.flags),
    current: s.current ?? 0,
    status: s.status === "submitted" ? "submitted" : "in_progress",
  };
}

/** このセットで解答中の、本人のセッションを探す（開始画面の「続きから再開」に使う）。なければ null */
export async function findInProgressSession(setId: string): Promise<{ id: string } | null> {
  const res = await client.models.ExamSession.list({
    filter: { setId: { eq: setId }, status: { eq: "in_progress" } },
    authMode: "userPool",
  });
  return res.data[0] ? { id: res.data[0].id } : null;
}

/** 途中保存 */
export async function saveUserSession(
  sessionId: string,
  answers: (Choice | null)[],
  flags: boolean[],
  current: number,
): Promise<void> {
  const res = await client.mutations.saveSession(
    { sessionId, answers: JSON.stringify(answers), flags: JSON.stringify(flags), current },
    { authMode: "userPool" },
  );
  unwrap(res);
}

/** 提出して採点を受ける */
export async function submitUserAttempt(
  sessionId: string,
  answers: (Choice | null)[],
  flags: boolean[],
): Promise<AttemptResult> {
  const res = await client.mutations.submitAttempt(
    { sessionId, answers: JSON.stringify(answers), flags: JSON.stringify(flags) },
    { authMode: "userPool" },
  );
  return unwrap<AttemptResult>(res);
}
