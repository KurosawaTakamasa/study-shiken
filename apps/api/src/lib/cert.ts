/*
  ================================================================
  AWS 認定（クラウドプラクティショナー CLF・ソリューションアーキテクト アソシエイト SAA）の問題と、本人の記録を読む
  （Cloudflare 移行の CF-5）
  ================================================================
  今の Lambda の部品 apps/fe/amplify/functions/_lib/cert.ts・cert-attempts.ts を、API の Worker に移したものです。
  関数はどれも、最初に「どの試験か」（ExamId："clf" | "saa" | "aib" | "sc" | "gk" | "pyj" | "dva"）を受け取ります。
  情報処理安全確保支援士（sc ＝ 科目A-2。2026-12-05）も、同じ関数・同じ表で扱います（記号が ア〜エ なのは試験の設定の labels で決まる）。
  G検定（gk。2026-12-13 の GK-4）も同じです（記号は A〜D の4つ。docs/spec/21-g-kentei.md）。
  Python 3 エンジニア認定実践試験（pyj。2026-12-15 の PY-4）も同じです（記号は A〜D の4つ。docs/spec/22-python-jissen.md）。
  AWS 認定 デベロッパー アソシエイト（dva。2026-12-21）も同じです（SAA と同じ形。docs/spec/25-aws-dva.md）。

  ■ 問題は Worker に同梱している
    問題（問題文・正解・解説）と回の組は、DB ではなく src/content/clf-pool.json・saa-pool.json・aib-pool.json・sc-pool.json・gk-pool.json・pyj-pool.json から読みます（AI Business Strategist の aib は 2026-12-03、情報処理安全確保支援士の sc は 2026-12-05、G検定の gk は 2026-12-13、Python 3 実践試験の pyj は 2026-12-15 に足した）。
    これらは packages/cert-core の回を組むスクリプト（npm run sets:build -w @study-shiken/cert-core -- --exam clf）が作るファイルで、
    出してよい問題（reviewed・published）だけが入っています（CLAUDE.md のルール6）。

  ■ 試験の取り違えを防ぐ
    回の ID・問題の ID は、試験のファイルの中からだけ探します。たとえば exam が "clf" のとき、
    SAA の回の ID（saa-mock-01）を送られても「見つからない」になります。記録を読むときも WHERE exam = ? で絞ります。

  ■ 正解はこのファイルから外に出さない（CLAUDE.md のルール1）
    toPublicQuestion は、画面に送ってよい項目だけを取り出します。正解・解説は、採点のあとにだけ返します。

  ■ 本人の記録だけを読む（CLAUDE.md ルール2）
    記録を読む関数は userId（ログインの印から取り出した本人の ID）で WHERE userId = ? と絞ります。
*/

import { parseExamId, type ExamId } from "@study-shiken/cert-core/exam-spec";
import type { PoolFile, PoolQuestion } from "@study-shiken/cert-core/build-files";
import type { AttemptRecord } from "@study-shiken/cert-core/my-stats";
import type { CertSet } from "@study-shiken/cert-core/sets";
import type { HistoryRow } from "@study-shiken/cert-core/single";
import type { PublicQuestion } from "@study-shiken/cert-core/types";

import clfPoolJson from "../content/clf-pool.json";
import saaPoolJson from "../content/saa-pool.json";
import aibPoolJson from "../content/aib-pool.json";
import scPoolJson from "../content/sc-pool.json";
import gkPoolJson from "../content/gk-pool.json";
import pyjPoolJson from "../content/pyj-pool.json";
import dvaPoolJson from "../content/dva-pool.json";
import { parseJson, toBool } from "./db";
import { ApiError } from "./errors";

/** 同梱した1問分（問題文と、正解・解説） */
export type CertPoolQuestion = PoolQuestion;

/*
  試験の ID → 同梱したファイルの中身。
  JSON の読み込みは配列の中の文字を string としか見ないので、型を付け直します（as unknown as ＝ 型を言い直す書き方）。
  Partial（＝ すべての試験の分がそろっていなくてよい型）にしているのは、試験の設定（cert-core）に先に足して、
  API で出すのはあとにする試験があるためです。G検定（gk。2026-12-12）は、問題作りのために設定だけ先に足しました。
  画面を作る GK-4（2026-12-13。docs/spec/21-g-kentei.md）で、下の gk を足しました。
  Python 3 実践試験（pyj）も設定だけ先に足し（2026-12-15 の PY-1）、画面を作る PY-4（2026-12-15）で下の pyj を足しました。
  これからも、設定だけ先に足した試験は、ここに書くまで requireExam が断ります（出すつもりのない試験の記録が D1 に入らないように）。
*/
const POOLS: Readonly<Partial<Record<ExamId, PoolFile>>> = {
  clf: clfPoolJson as unknown as PoolFile,
  saa: saaPoolJson as unknown as PoolFile,
  // AI Business Strategist（2026-12-03）。問題が reviewed になるまでは、回も問題も空のファイル（どの回の ID も「見つからない」になる）
  aib: aibPoolJson as unknown as PoolFile,
  // 情報処理安全確保支援士 科目A-2（2026-12-05）。問題がそろって回を組むまでは、回も問題も空のファイル（AIB の最初と同じ）
  sc: scPoolJson as unknown as PoolFile,
  // G検定（2026-12-13 の GK-4）。reviewed の 165問から、模擬試験 第1回（145問）と分野別の練習の回を組んだファイル
  gk: gkPoolJson as unknown as PoolFile,
  // Python 3 実践試験（2026-12-15 の PY-4）。reviewed の 165問から、模擬試験 第1回・第2回（40問ずつ）と分野別の練習の回を組んだファイル
  pyj: pyjPoolJson as unknown as PoolFile,
  /*
    AWS デベロッパー アソシエイト（2026-12-21）。問題を変換して reviewed になるまでは、回も問題も空のファイル
    （AIB・SC のはじめと同じ。どの回の ID も「見つからない」になる）。問題がそろったら、回を組むスクリプトで作り直す
  */
  dva: dvaPoolJson as unknown as PoolFile,
};

/**
 * 画面から届いた試験の ID を確かめる。知らない値・まだ API で出していない試験なら例外にする（その先の処理をさせない）。
 *
 * @param value 画面から届いた値
 * @returns 試験の ID（"clf" | "saa" | "aib" | "sc" | "gk" | "pyj" | "dva"。同梱したファイルがある試験だけ）
 */
export function requireExam(value: unknown): ExamId {
  const exam = parseExamId(value);
  if (!exam || !POOLS[exam]) throw new ApiError(400, "試験の指定が正しくありません");
  return exam;
}

/**
 * 試験の同梱したファイルを返す。
 *
 * @param exam 試験の ID（requireExam で確かめたもの）
 * @returns 同梱したファイルの中身。まだ API で出していない試験なら例外（requireExam を通っていれば来ない）
 */
function poolOf(exam: ExamId): PoolFile {
  const pool = POOLS[exam];
  if (!pool) throw new ApiError(400, "試験の指定が正しくありません");
  return pool;
}

/**
 * 回を ID で探す（その試験の回の中だけ）。
 *
 * @param exam 試験の ID（requireExam で確かめたもの）
 * @param setId 回の ID（画面から届いた値。知らない ID なら null）
 * @returns 回。なければ null
 */
export function getCertSet(exam: ExamId, setId: unknown): CertSet | null {
  if (typeof setId !== "string") return null;
  const set = poolOf(exam).sets.find((s) => s.id === setId);
  // 回のデータに入っている試験の ID も確かめる（ファイルの取り違えがあっても、別の試験の回を出さないため）
  return set && set.exam === exam ? set : null;
}

/**
 * すべての回の、ID・種類・分野・番号・名前（入口のマイページの「次にやること」で使う）。
 * 問題の ID の一覧（questionIds）は返しません（使わないものは渡さない）。
 *
 * @param exam 試験の ID
 * @returns 回の一覧（同梱したファイルの順）
 */
export function allCertSetRefs(exam: ExamId): Pick<CertSet, "id" | "mode" | "domain" | "number" | "title">[] {
  return poolOf(exam).sets.map((s) => ({ id: s.id, mode: s.mode, domain: s.domain, number: s.number, title: s.title }));
}

/**
 * 回の問題を、出す順に返す（正解・解説を含む。採点するときだけ使う）。
 *
 * @param exam 試験の ID
 * @param set 回（getCertSet で探したもの）
 * @returns 問題の並び
 */
export function certQuestionsOf(exam: ExamId, set: CertSet): CertPoolQuestion[] {
  const questions = poolOf(exam).questions;
  return set.questionIds.map((id) => {
    // 回の組を作るときに確かめているので、ここに来ることはないはず（来たら、同梱のファイルが壊れている）
    if (!Object.hasOwn(questions, id)) throw new Error(`問題 ${id} が見つかりません`);
    return questions[id];
  });
}

/**
 * 1問を ID で探す（その試験の問題の中だけ。1問ずつのモードで使う。正解・解説を含む）。
 *
 * @param exam 試験の ID
 * @param id 問題の ID（画面から届いた値。知らない ID・形の違う値なら null）
 * @returns 問題。なければ null
 */
export function getCertQuestion(exam: ExamId, id: unknown): CertPoolQuestion | null {
  const questions = poolOf(exam).questions;
  // Object.hasOwn ＝ そのオブジェクト自身が持つ項目か。"constructor" のような、元から付いている名前を問題と取り違えないため
  if (typeof id !== "string" || !Object.hasOwn(questions, id)) return null;
  return questions[id];
}

/**
 * 出してよい問題すべて（ID の順。1問ずつのモード・マイページの集計で使う）。
 *
 * @param exam 試験の ID
 * @returns 問題の並び
 */
export function allCertQuestions(exam: ExamId): CertPoolQuestion[] {
  return Object.values(poolOf(exam).questions).sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * 画面に送ってよい項目だけを取り出す（正解・解説を入れない）。
 * code（ポリシーの JSON などのコードのかたまり）は問題文の一部なので、ある問題だけ入れます。
 * SC の問題文の表・コード（blocks）と過去問の出典（source）も、問題文の一部なので、ある問題だけ入れます（2026-12-05）。
 *
 * @param q 同梱した1問分
 * @returns 問題文・コード・表・出典・選択肢・分野・テーマ・正解の数
 */
export function toPublicQuestion(q: CertPoolQuestion): PublicQuestion {
  const base: PublicQuestion = {
    id: q.id,
    domain: q.domain,
    topic: q.topic,
    question: q.question,
    choices: q.choices,
    answerCount: q.answerCount,
  };
  return {
    ...base,
    ...(q.code ? { code: q.code } : {}),
    ...(q.blocks ? { blocks: q.blocks } : {}),
    ...(q.source ? { source: q.source } : {}),
    // 選択肢がコードの印（Python 3 実践試験の一部の問題だけ。画面が選択肢を等幅で出すのに使う。2026-12-15 の PY-4）
    ...(q.codeChoices ? { codeChoices: true as const } : {}),
  };
}

/**
 * 回の問題の「形」（問題の ID と選択肢の数）。解答の形を確かめる parseAnswerMap に渡す。
 *
 * @param questions 問題の並び
 * @returns 問題の ID と選択肢の数の並び
 */
export function shapeOf(questions: readonly CertPoolQuestion[]): { id: string; choiceCount: number }[] {
  return questions.map((q) => ({ id: q.id, choiceCount: q.choices.length }));
}

/** D1 に保存した AWS 認定のセッション（今の CertSessionItem と同じ形） */
export type CertSessionItem = {
  id: string;
  exam: ExamId;
  userId: string;
  setId: string;
  startedAt: string;
  minutes: number | null;
  deadline: string | null;
  answers: Record<string, unknown>;
  status: "in_progress" | "submitted";
};

/**
 * 本人のセッションを読む。ない・本人のものでない・保存した試験の ID が知らない値なら null。
 *
 * @param db D1 のデータベース
 * @param sessionId セッションの ID（画面から届いた値）
 * @param userId 本人の ID
 */
export async function getOwnCertSession(db: D1Database, sessionId: unknown, userId: string): Promise<CertSessionItem | null> {
  if (typeof sessionId !== "string") return null;
  const row = await db
    .prepare("SELECT id, exam, userId, setId, startedAt, minutes, deadline, answers, status FROM CertSession WHERE id = ? AND userId = ?")
    .bind(sessionId, userId)
    .first<Omit<CertSessionItem, "answers" | "exam"> & { answers: string; exam: string }>();
  if (!row) return null;
  const exam = parseExamId(row.exam);
  if (!exam) return null;
  return {
    ...row,
    exam,
    minutes: row.minutes ?? null,
    deadline: row.deadline ?? null,
    answers: parseJson<Record<string, unknown>>(row.answers) ?? {},
  };
}

/**
 * 本人の、その試験の解答の記録をすべて読む（1問ずつのモードの出す順番・マイページの「1問ずつの記録」に使う）。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 * @param exam 試験の ID
 */
export async function listOwnCertHistory(db: D1Database, userId: string, exam: ExamId): Promise<HistoryRow[]> {
  const { results } = await db
    .prepare("SELECT questionId, correct, answeredAt, mode FROM CertAnswerHistory WHERE userId = ? AND exam = ?")
    .bind(userId, exam)
    .all<{ questionId: string; correct: number; answeredAt: string; mode: string }>();
  return results.map((r) => ({ questionId: r.questionId, correct: toBool(r.correct) ?? false, answeredAt: r.answeredAt, mode: r.mode }));
}

/**
 * 本人の、その試験の受験をすべて、新しい順に読む（AWS 認定のマイページと、入口のマイページで使う）。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 * @param exam 試験の ID
 */
export async function listOwnCertAttempts(db: D1Database, userId: string, exam: ExamId): Promise<AttemptRecord[]> {
  const { results } = await db
    .prepare(
      "SELECT id, exam, setId, mode, correctCount, total, rate, durationSec, byDomain, submittedAt FROM CertAttempt WHERE userId = ? AND exam = ? ORDER BY submittedAt DESC",
    )
    .bind(userId, exam)
    .all<Omit<AttemptRecord, "byDomain" | "exam"> & { byDomain: string; exam: string }>();
  return results.map((r) => ({ ...r, exam, byDomain: parseJson<AttemptRecord["byDomain"]>(r.byDomain) ?? [] }));
}
