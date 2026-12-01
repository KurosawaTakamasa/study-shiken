/*
  ================================================================
  ログインした人が呼ぶ API（共通のバックエンドの Lambda）をまとめたもの（MX-7 後半。2026-11-29）
  ================================================================
  基本情報のアプリのバックエンド（apps/fe/amplify）にある、AWS AI 用のカスタム操作を呼びます。
    startAifSession  … 回を始める（問題文だけが返る）
    saveAifSession   … 途中の解答を保存する
    submitAifAttempt … 提出する（サーバーで採点・保存し、正解・解説が返る）
    getAifMyStats    … マイページの成績
    getAifResume     … 続きから再開できるセッション（2026-11-29）
    getAifReview     … 過去の受験の見直し（2026-11-29）
    getAifSingle / submitAifSingle … 1問ずつのモード（2026-11-29）
  どれもログインしている人だけが呼べます（AppSync の認可ルールと、Lambda の requireSub の2か所で確かめる）。
  ブラウザ側の部品（"use client"）からだけ使います。ゲストの出題・採点は src/app/actions.ts（サーバーアクション）です。

  ■ Schema の型
    generateClient<Schema>() ＝ スキーマ（apps/fe/amplify/data/resource.ts）の型に合わせて、API を呼ぶ道具を作る関数。
    型だけを読み込む（import type）ので、バックエンドのコードがブラウザに送られることはありません。

  ■ JSON の返り値
    カスタム操作の返り値は JSON（a.json）にしているので、文字列で届くことがあります。parseJson で直してから使います
    （基本情報の src/lib/api.ts と同じ）。
*/

import type { AnswerMap, GradedItem, GradedSet } from "@study-shiken/aif-core/grading";
import type { AifMyStats, AifSingleStats } from "@study-shiken/aif-core/my-stats";
import type { DomainId, Label, PublicQuestion } from "@study-shiken/aif-core/types";
import type { SingleOrder } from "@study-shiken/aif-core/single";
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

/** マイページの成績（連続学習日数と、1問ずつの記録つき。single は 2026-11-30） */
export type MyStatsWithStreak = AifMyStats & {
  streak: { current: number; longest: number; studiedToday: boolean; ifStudyToday: number };
  single: AifSingleStats;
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

/** 続きから再開できるセッション（startSession の結果に、途中の解答が付く） */
export type ResumableSession = StartedSession & { answers: AnswerMap };

/**
 * その回の、続きから再開できるセッションを読む（2026-11-29）。
 *
 * @param setId 回の ID
 * @returns 再開できるセッション。なければ null
 */
export async function fetchResume(setId: string): Promise<ResumableSession | null> {
  const res = await api().queries.getAifResume({ setId }, { authMode: "userPool" });
  if (res.errors && res.errors.length > 0) throw new Error(res.errors[0].message);
  // 再開できるセッションがないときは、Lambda が null を返す（unwrap は null をエラーにするので使わない）
  return res.data === null || res.data === undefined ? null : parseJson<ResumableSession>(res.data);
}

/** 過去の受験の見直し（採点の結果に、回と受験の情報・問題文が付く） */
export type AttemptReview = GradedSet & {
  attemptId: string;
  setId: string;
  title: string;
  mode: "mock" | "practice";
  submittedAt: string;
  durationSec: number;
  late: boolean;
  questions: PublicQuestion[];
};

/**
 * 過去の受験の見直しを読む（本人の受験だけ）。
 *
 * @param attemptId 受験の ID
 */
export async function fetchReview(attemptId: string): Promise<AttemptReview> {
  return unwrap<AttemptReview>(await api().queries.getAifReview({ attemptId }, { authMode: "userPool" }));
}

/** 1問ずつのモードの問題と、問題の数の内訳 */
export type SingleBatch = {
  counts: { total: number; unanswered: number; wrong: number; correct: number };
  // 分野ごとの問題の数（2026-12-01。チェックの枠の横に出す。分野の数だけで、正解・解説は含まない）
  domainCounts?: Record<DomainId, number>;
  questions: PublicQuestion[];
};

/**
 * 1問ずつのモードの問題を読む（最大10問）。
 *
 * 2026-12-01 の UI の見直しで、分野をチェックでいくつでも選べるようにしたので、分野は一覧（domains）で送ります。
 * Lambda には1つの番号の引数（domain）も残っていますが、この画面では使いません。
 * 空の一覧（何も選んでいない）は、Lambda が断ります。画面でも、何も選んでいないときは開始できないようにしています。
 *
 * @param domains 分野の番号の一覧（1〜5）。null ならすべての分野
 * @param order 出し方（おすすめ順・ランダム・未解答だけ・間違えた問題だけ。packages/aif-core/src/single.ts）
 */
export async function fetchSingle(domains: readonly DomainId[] | null, order: SingleOrder = "recommended"): Promise<SingleBatch> {
  return unwrap<SingleBatch>(
    await api().queries.getAifSingle({ domains: domains ? [...domains] : null, order }, { authMode: "userPool" }),
  );
}

/**
 * 1問ずつのモードで1問を採点する（記録に残る）。
 *
 * @param questionId 問題の ID
 * @param answer 選んだ記号（ちょうど決められた数）
 * @returns 正誤・あなたの解答・正解・解説
 */
export async function submitSingle(questionId: string, answer: Label[]): Promise<GradedItem> {
  return unwrap<GradedItem>(
    await api().mutations.submitAifSingle({ questionId, answer: JSON.stringify(answer) }, { authMode: "userPool" }),
  );
}
