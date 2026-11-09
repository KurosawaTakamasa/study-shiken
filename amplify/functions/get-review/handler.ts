/*
  ================================================================
  Lambda getReview：過去の受験を見直す（マイページ。本人の受験だけ）
  ================================================================
  だれが呼べるか：ログインユーザー（本人の受験だけ）
  受け取るもの：受験ID（attemptId）
  返すもの：shared/types/mypage.ts の ReviewResponse
    full    … 提出したときと同じ結果（採点結果・問題本文・正解・解説）。結果画面でそのまま表示できる
    summary … 得点と、問題ごとの正誤だけ（正解の記号・解説は入れない）

  ■ どこまで見せるか（shared/my-stats.ts の reviewPolicy。03-features.md 4-2）
    有料会員                     → すべての受験を full
    無料会員の、直近1回の受験     → 無料セットなら full、有料セットなら summary
    無料会員の、それより前の受験   → 見せない（エラーで「有料会員になると…」と案内する）
    この判定は、必ずこの Lambda（サーバー側）で行います。画面でボタンを隠すだけだと、
    開発者ツールで直接この API を呼ばれたときに、見せてはいけない解説が返ってしまうためです
    （CLAUDE.md の「絶対に守るルール」2）。

  ■ 正解・解説（QuestionKey）は full のときだけ読む
    summary・見せないときには、QuestionKey のテーブルを読みもしません（CLAUDE.md の「絶対に守るルール」1）。
    「読んでから返す前に消す」にしないのは、消し忘れ1つで解説が漏れてしまうためです。

  ■ 採点のやり直し
    full のときは、保存した解答（AnswerHistory の chosen）を、今の正解でもう一度採点します（_lib/grading.ts）。
    こうすると、提出直後の結果画面と同じ形（分野別の正答率など）を、保存していない項目まで作り直せます。
*/

import { GetCommand, QueryCommand, type QueryCommandOutput } from "@aws-sdk/lib-dynamodb";

import { isPremium } from "../../../shared/entitlement";
import type { ExamMode } from "../../../shared/grading";
import { reviewPolicy } from "../../../shared/my-stats";
import type { ReviewResponse } from "../../../shared/types/mypage";
import { CHOICES, type Choice } from "../../../shared/types/question";
import type { Schema } from "../../data/resource";
import { ddb, getBodies, getEntitlement, getExamSet, getKeys, tableName, type ExamSetItem } from "../_lib/db";
import { gradeSet } from "../_lib/grading";
import { requireSub } from "../_lib/identity";

/**
 * 索引（GSI）の名前。GSI ＝ id 以外の項目で検索できるようにする、テーブルの索引。
 * 名前は Amplify が data/resource.ts の secondaryIndexes から自動で付けたものです。
 * この索引への Query の権限は、amplify/backend.ts でこの関数にだけ付けています。
 */
const ATTEMPT_BY_USER_INDEX = "attemptsByUserIdAndSubmittedAt"; //  Attempt の userId ＋ submittedAt
const HISTORY_BY_ATTEMPT_INDEX = "answerHistoriesByAttemptId"; //   AnswerHistory の attemptId

/** 他人の受験か、存在しない受験かを区別しないための、共通のエラー文 */
const NOT_FOUND_MESSAGE = "受験の記録が見つかりません";

/** DynamoDB に保存されている受験結果（Attempt）の項目のうち、ここで使うもの */
type AttemptItem = {
  id: string;
  userId: string;
  setId: string;
  mode: ExamMode;
  correctCount: number;
  total: number;
  score: number | null;
  durationSec: number;
  late?: boolean | null;
  submittedAt: string;
};

/** 1問ごとの記録（AnswerHistory）のうち、ここで使うもの */
type AnswerRecord = { chosen: Choice | null; correct: boolean };

export const handler: Schema["getReview"]["functionHandler"] = async (event): Promise<ReviewResponse> => {
  const sub = requireSub(event.identity);

  // 1. 受験の記録を読む。本人のものでなければ、存在しないときと同じエラーにする
  const attempt = await getOwnAttempt(event.arguments.attemptId, sub);
  if (!attempt) throw new Error(NOT_FOUND_MESSAGE);

  // 2. 見せ方を決めるための材料を、同時に読む（Promise.all ＝ いくつかの読み込みを並行して待つ）
  const [latestId, set, entitlement] = await Promise.all([
    getLatestAttemptId(sub),
    getExamSet(attempt.setId),
    getEntitlement(sub),
  ]);
  const level = reviewPolicy({
    premium: isPremium(entitlement, new Date()),
    isLatest: latestId === attempt.id,
    // セットがなくなっていたら、有料セットとして扱う（分からないときは、見せすぎない側に倒す）
    setIsFree: set?.isFree ?? false,
  });
  if (level === "denied") throw new Error("有料会員になると、すべての受験を見直せます");

  // 3. その受験の1問ごとの記録と、問題の並び順
  const records = await listAnswerRecords(attempt.id, sub);
  const questionIds = orderOfQuestions(set, records);
  const title = set?.title ?? attempt.setId;

  if (level === "summary") {
    // 正誤だけを返す。正解の記号・解説は読まない・入れない
    return {
      level: "summary",
      attempt: {
        attemptId: attempt.id,
        setId: attempt.setId,
        title,
        mode: attempt.mode,
        correctCount: attempt.correctCount,
        total: attempt.total,
        score: attempt.score ?? null,
        durationSec: attempt.durationSec,
        submittedAt: attempt.submittedAt,
      },
      questions: questionIds.map((questionId, i) => ({
        no: i + 1,
        questionId,
        chosen: records.get(questionId)?.chosen ?? null,
        correct: records.get(questionId)?.correct ?? false,
      })),
    };
  }

  // 4. full：見てよいと分かったので、ここで初めて正解・解説を読む
  //    プールから外した問題（廃棄など）は飛ばす（allowMissing）。正解は、本文が見つかった問題の分だけ読む
  const bodies = await getBodies(questionIds, true);
  const keys = await getKeys(bodies.map((b) => b.id));
  const answers = bodies.map((b) => records.get(b.id)?.chosen ?? null);
  const result = gradeSet(attempt.mode, bodies, keys, answers);

  return {
    level: "full",
    attemptId: attempt.id,
    setId: attempt.setId,
    title,
    late: attempt.late ?? false,
    result,
    bodies,
    keys,
    durationSec: attempt.durationSec,
    submittedAt: attempt.submittedAt,
  };
};

/**
 * 本人の受験の記録を1件読む。
 * 見つからないときと、他人の受験のときは、どちらも undefined を返します。
 * 「他人のものです」と区別して答えると、その ID の受験が存在することが分かってしまうためです。
 *
 * @param attemptId 受験ID（画面から届いた値）
 * @param sub 呼んだ人の sub（event.identity から取り出したもの）
 * @returns 本人の受験の記録。なければ undefined
 */
async function getOwnAttempt(attemptId: string, sub: string): Promise<AttemptItem | undefined> {
  const res = await ddb.send(new GetCommand({ TableName: tableName("TABLE_ATTEMPT"), Key: { id: attemptId } }));
  const item = res.Item as AttemptItem | undefined;
  return item && item.userId === sub ? item : undefined;
}

/**
 * 本人の、一番新しい受験の ID を読む（無料会員が見直せるのは、この1回だけ）。
 * 索引を submittedAt の新しい順（ScanIndexForward: false ＝ 並べ替えのキーの大きい順）に、1件だけ読みます。
 *
 * @param sub 本人の sub
 * @returns 一番新しい受験の ID。受験が1回もなければ undefined
 */
async function getLatestAttemptId(sub: string): Promise<string | undefined> {
  const res = await ddb.send(
    new QueryCommand({
      TableName: tableName("TABLE_ATTEMPT"),
      IndexName: ATTEMPT_BY_USER_INDEX,
      KeyConditionExpression: "userId = :sub",
      ExpressionAttributeValues: { ":sub": sub },
      ScanIndexForward: false,
      Limit: 1,
    }),
  );
  return res.Items?.[0]?.id as string | undefined;
}

/**
 * その受験の、1問ごとの記録を読む（索引で attemptId を指定して Query する）。
 * Query は1回で読める量に上限があるので、続き（LastEvaluatedKey）がなくなるまでくり返します（ページ送り）。
 *
 * @param attemptId 受験ID（本人のものと確かめ済み）
 * @param sub 本人の sub（念のため、本人の記録だけを使うために照らし合わせる）
 * @returns 問題ID → 選んだ答えと正誤
 */
async function listAnswerRecords(attemptId: string, sub: string): Promise<Map<string, AnswerRecord>> {
  const records = new Map<string, AnswerRecord>();
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const res: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: tableName("TABLE_ANSWER_HISTORY"),
        IndexName: HISTORY_BY_ATTEMPT_INDEX,
        KeyConditionExpression: "attemptId = :a",
        ExpressionAttributeValues: { ":a": attemptId },
        ProjectionExpression: "userId, questionId, chosen, correct",
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) {
      // 受験は本人のものと確かめ済みだが、万一ほかの人の記録が混ざっても使わない
      if (item.userId !== sub) continue;
      records.set(item.questionId as string, { chosen: toChoice(item.chosen), correct: item.correct === true });
    }
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return records;
}

/**
 * 保存されている「選んだ答え」を、選択肢の記号（ア〜コ）か null に直す。
 * 記号以外の値が入っていたら（データの誤りなど）、未解答として扱います。
 */
function toChoice(value: unknown): Choice | null {
  return (CHOICES as readonly unknown[]).includes(value) ? (value as Choice) : null;
}

/**
 * 問題を並べる順番を決める。
 * ふつうはセットの出題順（questionIds）。セットがなくなっていたら、記録にある問題を ID の順に並べます
 * （記録には出題順が残っていないため。並びを毎回同じにするために ID で並べ替える）。
 *
 * @param set 受験したセット（なくなっていれば undefined）
 * @param records その受験の1問ごとの記録
 * @returns 問題IDの一覧（この順に表示する）
 */
function orderOfQuestions(set: ExamSetItem | undefined, records: Map<string, AnswerRecord>): string[] {
  if (set) return set.questionIds;
  return [...records.keys()].sort((a, b) => a.localeCompare(b));
}
