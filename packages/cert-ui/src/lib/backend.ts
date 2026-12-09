/*
  ================================================================
  ログインした人が呼ぶ API の操作をまとめたもの（AWS 認定 CLF・SAA・AIB で共通。docs/spec/13-aws-clf-saa.md の AWS-8）
  ================================================================
  API の Worker（apps/api/src/routes/cert-exam.ts）にある、AWS 認定（CLF・SAA・AIB）用の操作を呼びます。
    startCertSession  … 回を始める（問題文だけが返る）
    saveCertSession   … 途中の解答を保存する
    submitCertAttempt … 提出する（サーバーで採点・保存し、正解・解説が返る）
    getCertMyStats    … マイページの成績
    getCertResume     … 続きから再開できるセッション
    getCertReview     … 過去の受験の見直し
    getCertSingle / submitCertSingle … 1問ずつのモード
  どれもログインしている人だけが呼べます（API が、ログインの印＝cookie から本人を決めて、毎回確かめる。CLAUDE.md のルール2）。
  ブラウザ側の部品（"use client"）からだけ使います。ゲストの出題・採点は、各アプリの src/app/actions.ts（サーバーアクション）です。

  ■ AWS AI（apps/aif/src/lib/aif-backend.ts）との違い：試験の ID（exam）を毎回渡す
    CLF・SAA・AIB は、同じ表・同じ操作を使います（13-aws-clf-saa.md 4章の案2）。どちらの試験の操作かを、
    引数の exam（"clf" | "saa" | "aib" | "sc"）で伝えます。API は exam を確かめ、その試験の問題・記録だけを使います
    （CLF のマイページに SAA の記録が混ざらない）。
    exam は、ここではサイトの設定（site.ts の CertSite）の値をそのまま渡します。画面で書き換えられても、
    API は自分の持つ試験の一覧と記録の exam の項目で確かめるので、別の人の記録が見えることはありません。

  ■ 呼び方
    共通の部品 callApi（packages/ui/src/api/client.ts）で、このサイトの /api/v1/<操作の名前> へ POST します。
    それを各アプリの src/app/api/[...path]/route.ts が、API の Worker へ取り次ぎます（Service Binding）。
    API がエラーを返すと、callApi が ApiCallError（Error の一種）を投げます。message は API が付けた日本語の文言です。
*/

import type { DomainId, ExamId, SetMode } from "@study-shiken/cert-core/exam-spec";
import type { AnswerMap, GradedItem, GradedSet } from "@study-shiken/cert-core/grading";
import type { MyStats, SingleStats } from "@study-shiken/cert-core/my-stats";
import type { SingleOrder } from "@study-shiken/cert-core/single";
import type { Label, PublicQuestion } from "@study-shiken/cert-core/types";
import { callApi } from "@study-shiken/ui/api/client";

import type { InProgressItem } from "../../../../apps/fe/shared/in-progress";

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

/** マイページの成績（連続学習日数と、1問ずつの記録つき） */
export type MyStatsWithStreak = MyStats & {
  streak: { current: number; longest: number; studiedToday: boolean; ifStudyToday: number };
  single: SingleStats;
};

/**
 * 回を始める（ログインした人）。
 *
 * @param exam 試験の ID
 * @param setId 回の ID
 * @returns セッションの ID・時刻・問題文（正解・解説は入っていない）
 */
export async function startSession(exam: ExamId, setId: string): Promise<StartedSession> {
  return callApi<StartedSession>("startCertSession", { exam, setId });
}

/**
 * 途中の解答を保存する。
 *
 * @param exam 試験の ID
 * @param sessionId セッションの ID
 * @param answers 今の解答
 */
export async function saveSession(exam: ExamId, sessionId: string, answers: AnswerMap): Promise<void> {
  await callApi<{ savedAt: string }>("saveCertSession", { exam, sessionId, answers });
}

/**
 * 提出する。サーバーが採点して保存し、正解・解説を返す。
 *
 * @param exam 試験の ID
 * @param sessionId セッションの ID
 * @param answers 解答（ちょうど決められた数を選んだ問題だけ）
 */
export async function submitAttempt(exam: ExamId, sessionId: string, answers: AnswerMap): Promise<SubmittedAttempt> {
  return callApi<SubmittedAttempt>("submitCertAttempt", { exam, sessionId, answers });
}

/**
 * マイページの成績を読む。
 *
 * @param exam 試験の ID
 */
export async function fetchMyStats(exam: ExamId): Promise<MyStatsWithStreak> {
  return callApi<MyStatsWithStreak>("getCertMyStats", { exam });
}

/** 続きから再開できるセッション（startSession の結果に、途中の解答が付く） */
export type ResumableSession = StartedSession & { answers: AnswerMap };

/**
 * その回の、続きから再開できるセッションを読む。
 *
 * @param exam 試験の ID
 * @param setId 回の ID
 * @returns 再開できるセッション。なければ null
 */
export async function fetchResume(exam: ExamId, setId: string): Promise<ResumableSession | null> {
  // 再開できるセッションがないときは、API が null（JSON の null）を返す
  return (await callApi<ResumableSession | null>("getCertResume", { exam, setId })) ?? null;
}

/**
 * 本人の、この試験の「解いている途中の回」の一覧を読む（2026-12-06）。
 * 返るのは答えた数と全部の数だけで、選んだ答えの中身・正解・解説は入りません（API の listCertInProgress）。
 *
 * @param exam 試験の ID
 * @returns 途中の回（最後に触った日時の新しい順）。なければ空の配列
 */
export async function fetchInProgress(exam: ExamId): Promise<InProgressItem[]> {
  return (await callApi<InProgressItem[] | null>("listCertInProgress", { exam })) ?? [];
}

/** 過去の受験の見直し（採点の結果に、回と受験の情報・問題文が付く） */
export type AttemptReview = GradedSet & {
  attemptId: string;
  setId: string;
  title: string;
  mode: SetMode;
  submittedAt: string;
  durationSec: number;
  late: boolean;
  questions: PublicQuestion[];
};

/**
 * 過去の受験の見直しを読む（本人の受験だけ。API が本人と試験で絞って読む）。
 *
 * @param exam 試験の ID
 * @param attemptId 受験の ID
 */
export async function fetchReview(exam: ExamId, attemptId: string): Promise<AttemptReview> {
  return callApi<AttemptReview>("getCertReview", { exam, attemptId });
}

/** 1問ずつのモードの問題と、問題の数の内訳 */
export type SingleBatch = {
  counts: { total: number; unanswered: number; wrong: number; correct: number };
  // 分野ごとの問題の数（チェックの枠の横に出す。分野の数だけで、正解・解説は含まない）
  domainCounts?: Record<DomainId, number>;
  questions: PublicQuestion[];
};

/**
 * 1問ずつのモードの問題を読む（最大10問）。
 * 何も選んでいない（空の一覧）は、API が断ります。画面でも、何も選んでいないときは開始できないようにしています。
 *
 * @param exam 試験の ID
 * @param domains 分野の番号の一覧（1〜4）。null ならすべての分野
 * @param order 出し方（おすすめ順・ランダム・未解答だけ・間違えた問題だけ。packages/cert-core/src/single.ts）
 * @param shuffle 未解答の問題をランダムにするか（2026-12-06。省略は順番どおり。おすすめ順・未解答だけのときだけ効く）
 * @param applied 応用問題だけにするか（2026-12-09。省略はすべての問題。応用問題のある試験〈AIB〉だけで true にできる）
 */
export async function fetchSingle(
  exam: ExamId,
  domains: readonly DomainId[] | null,
  order: SingleOrder = "recommended",
  shuffle = false,
  applied = false,
): Promise<SingleBatch> {
  return callApi<SingleBatch>("getCertSingle", { exam, domains: domains ? [...domains] : null, order, shuffle, applied });
}

/**
 * 1問ずつのモードで1問を採点する（記録に残る）。
 *
 * @param exam 試験の ID
 * @param questionId 問題の ID
 * @param answer 選んだ記号（ちょうど決められた数。AWS は A〜E、SC は ア〜エ）
 * @returns 正誤・あなたの解答・正解・解説
 */
export async function submitSingle(exam: ExamId, questionId: string, answer: Label[]): Promise<GradedItem> {
  return callApi<GradedItem>("submitCertSingle", { exam, questionId, answer });
}
