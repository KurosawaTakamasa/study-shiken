/*
  ================================================================
  Lambda getAifReview：AWS AI の過去の受験の見直し（2026-11-29）
  ================================================================
  だれが呼べるか：ログインユーザー（本人の受験だけ）
  受け取るもの：受験の ID
  返すもの：受験の情報（回・日時・かかった時間）、問題文、問題ごとの「あなたの解答」・正解・解説・正誤

  ■ 本人の受験だけ
    受験の記録（AifAttempt）の userId が、ログイン情報の sub と同じときだけ返します。
    ほかの人の受験の ID を送られても「見つかりません」とし、あるかどうかも分からないようにします。

  ■ 今の正解で採点し直す
    問題ごとの「あなたの解答」は記録（AifAnswerHistory）から読み、正誤は今の正解で付け直します
    （基本情報の getReview と同じ。問題の正解を直したあとは、提出したときの正答率と違って見えることがある）。
*/

import { GetCommand, QueryCommand, type QueryCommandOutput } from "@aws-sdk/lib-dynamodb";
import { gradeSet, parseAnswerMap } from "@study-shiken/aif-core/grading";

import type { Schema } from "../../data/resource";
import { aifQuestionsOf, getAifSet, toPublicQuestion } from "../_lib/aif";
import { ddb, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";

/** AifAnswerHistory の attemptId の索引（GSI）の名前（amplify/backend.ts の権限と同じ名前。変えるときは両方を直す） */
const AIF_HISTORY_BY_ATTEMPT_INDEX = "aifAnswerHistoriesByAttemptId";

export const handler: Schema["getAifReview"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const res = await ddb.send(
    new GetCommand({ TableName: tableName("TABLE_AIF_ATTEMPT"), Key: { id: event.arguments.attemptId } }),
  );
  const attempt = res.Item as
    | { id: string; userId: string; setId: string; durationSec: number; submittedAt: string; late?: boolean }
    | undefined;
  if (!attempt || attempt.userId !== sub) throw new Error("受験が見つかりません");
  const set = getAifSet(attempt.setId);
  if (!set) throw new Error("回が見つかりません");

  // その受験の、問題ごとの記録（「あなたの解答」）
  const chosen: Record<string, string[]> = {};
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const page: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: tableName("TABLE_AIF_ANSWER_HISTORY"),
        IndexName: AIF_HISTORY_BY_ATTEMPT_INDEX,
        KeyConditionExpression: "attemptId = :a",
        ExpressionAttributeValues: { ":a": attempt.id },
        ExclusiveStartKey: startKey,
      }),
    );
    for (const h of page.Items ?? []) {
      // 念のため、本人の記録だけを使う（受験の ID は推測できないが、二重に確かめる）
      if (h.userId === sub && typeof h.chosen === "string") chosen[h.questionId as string] = h.chosen.split(",");
    }
    startKey = page.LastEvaluatedKey;
  } while (startKey);

  const questions = aifQuestionsOf(set);
  const answers = parseAnswerMap(chosen, questions.map((q) => ({ id: q.id, choiceCount: q.choices.length })));
  return {
    attemptId: attempt.id,
    setId: set.id,
    title: set.title,
    mode: set.mode,
    submittedAt: attempt.submittedAt,
    durationSec: attempt.durationSec,
    late: attempt.late ?? false,
    questions: questions.map(toPublicQuestion),
    ...gradeSet(questions, answers),
  };
};
