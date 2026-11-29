/*
  ================================================================
  Lambda getAifResume：AWS AI の「続きから再開」（2026-11-29）
  ================================================================
  だれが呼べるか：ログインユーザー（本人のセッションだけ）
  受け取るもの：回の ID
  返すもの：その回の、本人の解答中のセッション（いちばん新しいもの）の、途中の解答・終了時刻・問題文。なければ null

  ■ 再開できるセッション
    「解答中（in_progress）」で、締め切り（終了時刻＋猶予30秒）を過ぎていないものだけです。
    締め切りを過ぎたセッションを再開させると、時間を延ばせてしまうためです（時間なしの練習には締め切りがない）。
    解答中のセッションは、AifSession の userId の索引で本人の分を探し、回の ID と状態で絞ります。

  ■ 正解は返さない
    返す問題は問題文だけです（toPublicQuestion。CLAUDE.md のルール1）。
*/

import { QueryCommand, type QueryCommandOutput } from "@aws-sdk/lib-dynamodb";
import { parseAnswerMap } from "@study-shiken/aif-core/grading";
import { canSave } from "@study-shiken/aif-core/session";

import { USER_ID_INDEX } from "../../../shared/account-deletion";
import type { Schema } from "../../data/resource";
import { aifQuestionsOf, getAifSet, toPublicQuestion, type AifSessionItem } from "../_lib/aif";
import { ddb, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";

export const handler: Schema["getAifResume"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const set = getAifSet(event.arguments.setId);
  if (!set) throw new Error("回が見つかりません");

  // 本人のセッションのうち、この回の解答中のもの（FilterExpression ＝ 読んだあとに条件で絞る指定）
  const sessions: AifSessionItem[] = [];
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const res: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: tableName("TABLE_AIF_SESSION"),
        IndexName: USER_ID_INDEX.AifSession,
        KeyConditionExpression: "userId = :sub",
        FilterExpression: "setId = :set AND #st = :inProgress",
        ExpressionAttributeNames: { "#st": "status" }, // status は DynamoDB の予約語なので別名で書く
        ExpressionAttributeValues: { ":sub": sub, ":set": set.id, ":inProgress": "in_progress" },
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) sessions.push(item as AifSessionItem);
    startKey = res.LastEvaluatedKey;
  } while (startKey);

  const now = new Date();
  const latest = sessions
    .filter((s) => canSave(s.status, s.deadline ?? null, now))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  if (!latest) return null;

  const questions = aifQuestionsOf(set);
  return {
    sessionId: latest.id,
    startedAt: latest.startedAt,
    minutes: latest.minutes ?? null,
    deadline: latest.deadline ?? null,
    // 保存してある解答も、形を確かめてから返す
    answers: parseAnswerMap(latest.answers, questions.map((q) => ({ id: q.id, choiceCount: q.choices.length }))),
    questions: questions.map(toPublicQuestion),
  };
};
