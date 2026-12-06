/*
  ================================================================
  ログインした人が呼ぶ API の操作をまとめたもの（MX-7 後半。2026-11-29。Cloudflare 移行の CF-6 で呼ぶ先を替えた）
  ================================================================
  API の Worker（apps/api/src/routes/aif-exam.ts）にある、AWS AI 用の操作を呼びます。
    startAifSession  … 回を始める（問題文だけが返る）
    saveAifSession   … 途中の解答を保存する
    submitAifAttempt … 提出する（サーバーで採点・保存し、正解・解説が返る）
    getAifMyStats    … マイページの成績
    getAifResume     … 続きから再開できるセッション（2026-11-29）
    getAifReview     … 過去の受験の見直し（2026-11-29）
    getAifSingle / submitAifSingle … 1問ずつのモード（2026-11-29）
  どれもログインしている人だけが呼べます（API が、ログインの印＝cookie から本人を決めて、毎回確かめる。CLAUDE.md のルール2）。
  ブラウザ側の部品（"use client"）からだけ使います。ゲストの出題・採点は src/app/actions.ts（サーバーアクション）です。

  ■ 呼び方（CF-6 で変えたところ）
    以前は Amplify の generateClient で AppSync（GraphQL）を呼んでいました。
    今は共通の部品 callApi（packages/ui/src/api/client.ts）で、このサイトの /api/v1/<操作の名前> へ POST します。
    それを src/app/api/[...path]/route.ts が API の Worker へ取り次ぎます。
    関数の名前と返す形は以前のままにしたので、使う側の部品（ExamRunner など）は変えずに済みます。

  ■ JSON の値
    以前の AppSync では、解答（answers・answer）を JSON の文字列にして送り、返り値も文字列で届くことがありました。
    新しい API は、送るのも返るのも JSON の値そのもの（{ 問題ID: ["A"] } など）なので、文字列に直す処理（JSON.stringify・parseJson）はなくしました。

  ■ エラー
    API がエラーを返すと、callApi が ApiCallError（Error の一種）を投げます。message は API が付けた日本語の文言
    （例：「このセッションは提出済みです」）で、以前の Lambda の文言と同じです。画面はこれまでどおり message を出せます。
*/

import type { AnswerMap, GradedItem, GradedSet } from "@study-shiken/aif-core/grading";
import type { AifMyStats, AifSingleStats } from "@study-shiken/aif-core/my-stats";
import type { DomainId, Label, PublicQuestion } from "@study-shiken/aif-core/types";
import type { SingleOrder } from "@study-shiken/aif-core/single";
import { callApi } from "@study-shiken/ui/api/client";

import type { InProgressItem } from "../../../fe/shared/in-progress";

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
  return callApi<StartedSession>("startAifSession", { setId });
}

/**
 * 途中の解答を保存する。
 *
 * @param sessionId セッションの ID
 * @param answers 今の解答
 */
export async function saveSession(sessionId: string, answers: AnswerMap): Promise<void> {
  await callApi<{ savedAt: string }>("saveAifSession", { sessionId, answers });
}

/**
 * 提出する。サーバーが採点して保存し、正解・解説を返す。
 *
 * @param sessionId セッションの ID
 * @param answers 解答（ちょうど決められた数を選んだ問題だけ）
 */
export async function submitAttempt(sessionId: string, answers: AnswerMap): Promise<SubmittedAttempt> {
  return callApi<SubmittedAttempt>("submitAifAttempt", { sessionId, answers });
}

/** マイページの成績を読む */
export async function fetchMyStats(): Promise<MyStatsWithStreak> {
  return callApi<MyStatsWithStreak>("getAifMyStats");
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
  // 再開できるセッションがないときは、API が null（JSON の null）を返す
  return (await callApi<ResumableSession | null>("getAifResume", { setId })) ?? null;
}

/**
 * 本人の、AWS AI の「解いている途中の回」の一覧を読む（2026-12-06）。
 * 返るのは答えた数と全部の数だけで、選んだ答えの中身・正解・解説は入りません（API の listAifInProgress）。
 *
 * @returns 途中の回（最後に触った日時の新しい順）。なければ空の配列
 */
export async function fetchInProgress(): Promise<InProgressItem[]> {
  return (await callApi<InProgressItem[] | null>("listAifInProgress")) ?? [];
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
  return callApi<AttemptReview>("getAifReview", { attemptId });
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
 * API には1つの番号の引数（domain）も残っていますが、この画面では使いません。
 * 空の一覧（何も選んでいない）は、API が断ります。画面でも、何も選んでいないときは開始できないようにしています。
 *
 * @param domains 分野の番号の一覧（1〜5）。null ならすべての分野
 * @param order 出し方（おすすめ順・ランダム・未解答だけ・間違えた問題だけ。packages/aif-core/src/single.ts）
 * @param shuffle 未解答の問題をランダムにするか（2026-12-06。省略は順番どおり。おすすめ順・未解答だけのときだけ効く）
 */
export async function fetchSingle(
  domains: readonly DomainId[] | null,
  order: SingleOrder = "recommended",
  shuffle = false,
): Promise<SingleBatch> {
  return callApi<SingleBatch>("getAifSingle", { domains: domains ? [...domains] : null, order, shuffle });
}

/**
 * 1問ずつのモードで1問を採点する（記録に残る）。
 *
 * @param questionId 問題の ID
 * @param answer 選んだ記号（ちょうど決められた数）
 * @returns 正誤・あなたの解答・正解・解説
 */
export async function submitSingle(questionId: string, answer: Label[]): Promise<GradedItem> {
  return callApi<GradedItem>("submitAifSingle", { questionId, answer });
}
