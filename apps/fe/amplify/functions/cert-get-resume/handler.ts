/*
  ================================================================
  Lambda getCertResume：AWS 認定（CLF・SAA）の「続きから再開」（AWS-7。2026-12-02）
  ================================================================
  だれが呼べるか：ログインユーザー（本人のセッションだけ）
  受け取るもの：試験の ID と、回の ID
  返すもの：その回の、本人の解答中のセッション（いちばん新しいもの）の、途中の解答・終了時刻・問題文。なければ null

  ■ 再開できるセッション
    「解答中（in_progress）」で、締め切り（終了時刻＋猶予30秒）を過ぎていないものだけです。
    締め切りを過ぎたセッションを再開させると、時間を延ばせてしまうためです（時間なしの練習には締め切りがない）。
    解答中のセッションは、CertSession の userId の索引で本人の分を探し、試験・回の ID・状態で絞ります。

  ■ 正解は返さない
    返す問題は問題文だけです（toPublicQuestion。CLAUDE.md のルール1）。
*/

import { QueryCommand, type QueryCommandOutput } from "@aws-sdk/lib-dynamodb";
import { parseAnswerMap } from "@study-shiken/cert-core/grading";
import { canSave } from "@study-shiken/cert-core/session";

import { USER_ID_INDEX } from "../../../shared/account-deletion";
import type { Schema } from "../../data/resource";
import { certQuestionsOf, getCertSet, requireExam, shapeOf, toPublicQuestion, type CertSessionItem } from "../_lib/cert";
import { ddb, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";

export const handler: Schema["getCertResume"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const exam = requireExam(event.arguments.exam);
  const set = getCertSet(exam, event.arguments.setId);
  if (!set) throw new Error("回が見つかりません");

  // 本人のセッションのうち、この試験・この回の解答中のもの（FilterExpression ＝ 読んだあとに条件で絞る指定）
  const sessions: CertSessionItem[] = [];
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const res: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: tableName("TABLE_CERT_SESSION"),
        IndexName: USER_ID_INDEX.CertSession,
        KeyConditionExpression: "userId = :sub",
        FilterExpression: "#exam = :exam AND setId = :set AND #st = :inProgress",
        ExpressionAttributeNames: { "#st": "status", "#exam": "exam" }, // status は DynamoDB の予約語なので別名で書く
        ExpressionAttributeValues: { ":sub": sub, ":exam": exam, ":set": set.id, ":inProgress": "in_progress" },
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) sessions.push(item as CertSessionItem);
    startKey = res.LastEvaluatedKey;
  } while (startKey);

  const now = new Date();
  const latest = sessions
    .filter((s) => canSave(s.status, s.deadline ?? null, now))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  if (!latest) return null;

  const questions = certQuestionsOf(exam, set);
  return {
    sessionId: latest.id,
    startedAt: latest.startedAt,
    minutes: latest.minutes ?? null,
    deadline: latest.deadline ?? null,
    // 保存してある解答も、形を確かめてから返す
    answers: parseAnswerMap(latest.answers, shapeOf(questions)),
    questions: questions.map(toPublicQuestion),
  };
};
