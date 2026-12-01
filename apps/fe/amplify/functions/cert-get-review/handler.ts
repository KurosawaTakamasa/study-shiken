/*
  ================================================================
  Lambda getCertReview：AWS 認定（CLF・SAA）の過去の受験の見直し（AWS-7。2026-12-02）
  ================================================================
  だれが呼べるか：ログインユーザー（本人の受験だけ）
  受け取るもの：試験の ID と、受験の ID
  返すもの：受験の情報（回・日時・かかった時間）、問題文、問題ごとの「あなたの解答」・正解・解説・正誤

  ■ 本人の、その試験の受験だけ
    受験の記録（CertAttempt）の userId が、ログイン情報の sub と同じで、試験の ID も合うときだけ返します。
    ほかの人の受験の ID や、別の試験の受験の ID を送られても「見つかりません」とし、あるかどうかも分からないようにします
    （SAA のサイトで CLF の受験を開けてしまうと、画面の分野の名前と記録が合わなくなるため）。

  ■ 今の正解で採点し直す
    問題ごとの「あなたの解答」は記録（CertAnswerHistory）から読み、正誤は今の正解で付け直します
    （AWS AI の getAifReview と同じ。問題の正解を直したあとは、提出したときの正答率と違って見えることがある）。
*/

import { GetCommand, QueryCommand, type QueryCommandOutput } from "@aws-sdk/lib-dynamodb";
import { getExamSpec } from "@study-shiken/cert-core/exam-spec";
import { gradeSet, parseAnswerMap } from "@study-shiken/cert-core/grading";

import { CERT_HISTORY_BY_ATTEMPT_INDEX } from "../../../shared/account-deletion";
import type { Schema } from "../../data/resource";
import { certQuestionsOf, getCertSet, requireExam, shapeOf, toPublicQuestion } from "../_lib/cert";
import { ddb, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";

export const handler: Schema["getCertReview"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const exam = requireExam(event.arguments.exam);
  const res = await ddb.send(
    new GetCommand({ TableName: tableName("TABLE_CERT_ATTEMPT"), Key: { id: event.arguments.attemptId } }),
  );
  const attempt = res.Item as
    | { id: string; exam: string; userId: string; setId: string; durationSec: number; submittedAt: string; late?: boolean }
    | undefined;
  if (!attempt || attempt.userId !== sub || attempt.exam !== exam) throw new Error("受験が見つかりません");
  const set = getCertSet(exam, attempt.setId);
  if (!set) throw new Error("回が見つかりません");

  // その受験の、問題ごとの記録（「あなたの解答」）
  const chosen: Record<string, string[]> = {};
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const page: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: tableName("TABLE_CERT_ANSWER_HISTORY"),
        IndexName: CERT_HISTORY_BY_ATTEMPT_INDEX,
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

  const questions = certQuestionsOf(exam, set);
  const answers = parseAnswerMap(chosen, shapeOf(questions));
  return {
    attemptId: attempt.id,
    exam,
    setId: set.id,
    title: set.title,
    mode: set.mode,
    submittedAt: attempt.submittedAt,
    durationSec: attempt.durationSec,
    late: attempt.late ?? false,
    questions: questions.map(toPublicQuestion),
    ...gradeSet(getExamSpec(exam), questions, answers),
  };
};
