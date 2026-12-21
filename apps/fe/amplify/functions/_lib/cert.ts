/*
  ================================================================
  AWS 認定（クラウドプラクティショナー CLF・ソリューションアーキテクト アソシエイト SAA）の Lambda で共通に使う部品
  （AWS-7。2026-12-02。docs/spec/13-aws-clf-saa.md 4-3）
  ================================================================
  AWS AI の _lib/aif.ts と同じ役割を、複数の試験で使えるようにしたものです。
  関数はどれも、最初に「どの試験か」（ExamId："clf" | "saa"）を受け取ります。

  ■ 問題は Lambda に同梱している
    問題（問題文・正解・解説）と回の組は、DB ではなく、apps/api/src/content/ の clf-pool.json・saa-pool.json から読みます。
    この2つは packages/cert-core の回を組むスクリプト（npm run sets:build -w @study-shiken/cert-core -- --exam clf）が作るファイルで、
    出してよい問題（reviewed・published）だけが入っています（CLAUDE.md のルール6）。
    Lambda を組み立てるとき（esbuild）に、JSON の中身がプログラムに取り込まれます。
    2つの試験のファイルを両方取り込みますが、使うのは、受け取った試験のファイルだけです（知らない試験は断る）。

  ■ 試験の取り違えを防ぐ
    回の ID・問題の ID は、試験のファイルの中からだけ探します。たとえば exam が "clf" のとき、
    SAA の回の ID（saa-mock-01）を送られても「見つからない」になります。
    また、回のデータ（CertSet）にも試験の ID が入っているので、念のため両方が合っていることも確かめます。

  ■ 正解はこのファイルから外に出さない
    toPublicQuestion は、画面に送ってよい項目（問題文・コード・選択肢・正解の数など）だけを取り出します。
    正解（answer）・解説（explanation）は、採点のあとにだけ返します（CLAUDE.md のルール1）。
*/

import { GetCommand, QueryCommand, type QueryCommandOutput } from "@aws-sdk/lib-dynamodb";
import { parseExamId, type ExamId } from "@study-shiken/cert-core/exam-spec";
import type { PoolFile, PoolQuestion } from "@study-shiken/cert-core/build-files";
import type { CertSet } from "@study-shiken/cert-core/sets";
import type { HistoryRow } from "@study-shiken/cert-core/single";
import type { PublicQuestion } from "@study-shiken/cert-core/types";

import { USER_ID_INDEX } from "../../../shared/account-deletion";
import { ddb, tableName } from "./db";
// 同梱するファイルは、Cloudflare 移行（CF-5）で API の Worker の置き場所に移した。移行が済むまでは Lambda もそこから読む
import clfPoolJson from "../../../../api/src/content/clf-pool.json";
import saaPoolJson from "../../../../api/src/content/saa-pool.json";

/** 同梱した1問分（問題文と、正解・解説） */
export type CertPoolQuestion = PoolQuestion;

/*
  試験の ID → 同梱したファイルの中身。
  JSON の読み込みは配列の中の文字を string としか見ないので、型を付け直します（as unknown as ＝ 型を言い直す書き方）。
*/
const POOLS: Readonly<Record<ExamId, PoolFile>> = {
  clf: clfPoolJson as unknown as PoolFile,
  saa: saaPoolJson as unknown as PoolFile,
  /*
    AI Business Strategist（2026-12-03 に試験の設定へ足した）。この Lambda は AWS 時代の名残で、AIB は Cloudflare の API だけで動かす。
    型（Record<ExamId, …>）を満たすためだけに、回も問題もない空の中身を置く（どの回の ID も「見つからない」になる）。
  */
  aib: { exam: "aib", sets: [], questions: {} } as unknown as PoolFile,
  // 情報処理安全確保支援士 科目A-2（2026-12-05）。AIB と同じく Cloudflare の API だけで動かすので、型を満たすための空の中身
  sc: { exam: "sc", sets: [], questions: {} } as unknown as PoolFile,
  // G検定（2026-12-12 に試験の設定へ足した）。AIB・SC と同じく、この Lambda では出さないので、型を満たすための空の中身
  gk: { exam: "gk", sets: [], questions: {} } as unknown as PoolFile,
  // Python 3 エンジニア認定実践試験（2026-12-15）。G検定と同じく、この Lambda では出さないので、型を満たすための空の中身
  pyj: { exam: "pyj", sets: [], questions: {} } as unknown as PoolFile,
  // AWS 認定 デベロッパー アソシエイト（2026-12-21）。Cloudflare の API だけで動かすので、型を満たすための空の中身
  dva: { exam: "dva", sets: [], questions: {} } as unknown as PoolFile,
};

/**
 * 画面から届いた試験の ID を確かめる。知らない値なら例外にする（その先の処理をさせない）。
 *
 * @param value 画面から届いた値
 * @returns 試験の ID（"clf" | "saa"）
 */
export function requireExam(value: unknown): ExamId {
  const exam = parseExamId(value);
  if (!exam) throw new Error("試験の指定が正しくありません");
  return exam;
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
  const set = POOLS[exam].sets.find((s) => s.id === setId);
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
  return POOLS[exam].sets.map((s) => ({ id: s.id, mode: s.mode, domain: s.domain, number: s.number, title: s.title }));
}

/**
 * 回の問題を、出す順に返す（正解・解説を含む。採点するときだけ使う）。
 *
 * @param exam 試験の ID
 * @param set 回（getCertSet で探したもの）
 * @returns 問題の並び
 */
export function certQuestionsOf(exam: ExamId, set: CertSet): CertPoolQuestion[] {
  const questions = POOLS[exam].questions;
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
  const questions = POOLS[exam].questions;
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
  return Object.values(POOLS[exam].questions).sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * 画面に送ってよい項目だけを取り出す（正解・解説を入れない）。
 * code（ポリシーの JSON などのコードのかたまり）は問題文の一部なので、ある問題だけ入れます。
 *
 * @param q 同梱した1問分
 * @returns 問題文・コード・選択肢・分野・テーマ・正解の数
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
  return q.code ? { ...base, code: q.code } : base;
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

/** DB に保存した AWS 認定のセッション */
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
 * 本人のセッションを読む。ほかの人のセッションの ID を送られても、本人のものでなければ null を返す
 * （「見つからない」と同じ扱いにして、他人のセッションがあるかどうかも分からないようにする）。
 * 保存してある試験の ID が知らない値のときも null にする（その先で、どの問題のファイルを使うか決められないため）。
 *
 * @param sessionId セッションの ID
 * @param sub 本人の sub
 * @returns セッション。ない・本人のものでないなら null
 */
export async function getOwnCertSession(sessionId: string, sub: string): Promise<CertSessionItem | null> {
  const res = await ddb.send(new GetCommand({ TableName: tableName("TABLE_CERT_SESSION"), Key: { id: sessionId } }));
  const item = res.Item as CertSessionItem | undefined;
  if (!item || item.userId !== sub) return null;
  const exam = parseExamId(item.exam);
  if (!exam) return null;
  return { ...item, exam, minutes: item.minutes ?? null, deadline: item.deadline ?? null };
}

/**
 * 本人の、その試験の解答の記録をすべて読む（1問ずつのモードの出す順番・マイページの「1問ずつの記録」に使う）。
 * CertAnswerHistory の userId＋answeredAt の索引（GSI）で本人の行を探し、FilterExpression（読んだあとに条件で絞る指定）で
 * その試験の行だけにします。読む項目は、問題の ID・正誤・時刻・モードだけです。
 * Query は1回で読める量に上限（1MB）があるので、続きがなくなるまでくり返します（ページ送り）。
 *
 * @param sub 本人の sub
 * @param exam 試験の ID
 * @returns 解答の記録
 */
export async function listOwnCertHistory(sub: string, exam: ExamId): Promise<HistoryRow[]> {
  const rows: HistoryRow[] = [];
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const res: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: tableName("TABLE_CERT_ANSWER_HISTORY"),
        IndexName: USER_ID_INDEX.CertAnswerHistory,
        KeyConditionExpression: "userId = :sub",
        FilterExpression: "#exam = :exam",
        ExpressionAttributeValues: { ":sub": sub, ":exam": exam },
        /*
          MODE は DynamoDB の予約語なので、#mode と別名で書く（予約語をそのまま書くとエラーになる）。
          exam は予約語ではないが、項目名はすべて別名で書く決まりにしておくと、あとで予約語に当たる項目を足しても壊れない
        */
        ProjectionExpression: "questionId, correct, answeredAt, #mode",
        ExpressionAttributeNames: { "#mode": "mode", "#exam": "exam" },
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) rows.push(item as HistoryRow);
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return rows;
}
