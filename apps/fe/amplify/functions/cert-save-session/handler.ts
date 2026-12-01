/*
  ================================================================
  Lambda saveCertSession：AWS 認定（CLF・SAA）の解答中のセッションを途中保存する（AWS-7。2026-12-02）
  ================================================================
  だれが呼べるか：ログインユーザー（本人のセッションだけ）
  受け取るもの：セッションの ID、解答（{ 問題ID: ["A"] } の形）
  返すもの：保存した時刻

  画面は解答を選ぶたびに（少し間をおいて）これを呼びます。時間切れの自動提出が締め切りに間に合わなかったときでも、
  ここで保存してあった解答で採点できるようにするためです（packages/cert-core/src/session.ts の decideSubmission）。
  締め切り（終了時刻＋猶予30秒）を過ぎたら、保存を断ります。
  試験の ID は受け取りません。セッションに保存してある試験の ID を使います（画面から届く値より確かなため）。
*/

import { UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { parseAnswerMap } from "@study-shiken/cert-core/grading";
import { canSave } from "@study-shiken/cert-core/session";

import type { Schema } from "../../data/resource";
import { certQuestionsOf, getCertSet, getOwnCertSession, shapeOf } from "../_lib/cert";
import { ddb, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";

export const handler: Schema["saveCertSession"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const session = await getOwnCertSession(event.arguments.sessionId, sub);
  if (!session) throw new Error("セッションが見つかりません");

  const now = new Date();
  if (!canSave(session.status, session.deadline, now)) {
    throw new Error("このセッションは保存できません（提出済みか、時間切れです）");
  }
  const set = getCertSet(session.exam, session.setId);
  if (!set) throw new Error("回が見つかりません");

  // 解答の形を、出題した問題と選択肢の数に照らして確かめる（出題していない問題の解答は捨てる）
  const answers = parseAnswerMap(event.arguments.answers, shapeOf(certQuestionsOf(session.exam, set)));

  /*
    ConditionExpression（条件）で「まだ解答中で、本人のもの」のときだけ書き換えます。
    読んでから書くまでの間に提出されていた場合に、提出済みのセッションを書き換えないためです。
    status は DynamoDB の予約語なので、#st という別名で書きます。
  */
  await ddb.send(
    new UpdateCommand({
      TableName: tableName("TABLE_CERT_SESSION"),
      Key: { id: session.id },
      UpdateExpression: "SET answers = :a, updatedAt = :u",
      ConditionExpression: "#st = :inProgress AND userId = :sub",
      ExpressionAttributeNames: { "#st": "status" },
      ExpressionAttributeValues: { ":a": answers, ":u": now.toISOString(), ":inProgress": "in_progress", ":sub": sub },
    }),
  );
  return { savedAt: now.toISOString() };
};
