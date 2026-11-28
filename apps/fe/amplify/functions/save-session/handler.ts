/*
  ================================================================
  Lambda saveSession：解答中のセッションを途中保存する
  ================================================================
  だれが呼べるか：ログインユーザー（本人のセッションだけ）
  受け取るもの：セッションID、解答、見直しチェック、今開いている問題の番号
  返すもの：保存した時刻

  締め切り（終了時刻＋猶予30秒）を過ぎたら保存を断ります（shared/session-time.ts の canSave）。
  画面は解答を選ぶたびにこれを呼ぶので、時間切れの直前までの解答がサーバーに残ります。
*/

import { UpdateCommand } from "@aws-sdk/lib-dynamodb";

import { parseAnswers, parseFlags } from "../../../shared/answers";
import { canSave } from "../../../shared/session-time";
import type { Schema } from "../../data/resource";
import { ddb, getBodies, getExamSet, getOwnSession, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";

export const handler: Schema["saveSession"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const { sessionId } = event.arguments;

  const session = await getOwnSession(sessionId, sub);
  if (!session) throw new Error("セッションが見つかりません");

  const now = new Date();
  if (!canSave(session.status, session.deadline, now)) {
    throw new Error("このセッションは保存できません（提出済みか、時間切れです）");
  }

  // 解答の形を、問題ごとの選択肢の数と照らし合わせて確かめる
  const set = await getExamSet(session.setId);
  if (!set) throw new Error("セットが見つかりません");
  const bodies = await getBodies(set.questionIds);
  const answers = parseAnswers(event.arguments.answers, bodies.map((b) => b.optionCount));
  const flags = parseFlags(event.arguments.flags, bodies.length);
  const current = event.arguments.current ?? 0;
  if (!Number.isInteger(current) || current < 0 || current >= bodies.length) {
    throw new Error("問題番号が正しくありません");
  }

  /*
    UpdateCommand ＝ 項目の一部だけを書き換える命令。
    ConditionExpression（条件）で「まだ解答中で、本人のもの」のときだけ書き換えます。
    読んでから書くまでの間に提出されていた場合に、提出済みのセッションを書き換えないためです。
  */
  await ddb.send(
    new UpdateCommand({
      TableName: tableName("TABLE_EXAM_SESSION"),
      Key: { id: session.id },
      UpdateExpression: "SET answers = :a, flags = :f, #cur = :c, updatedAt = :u",
      ConditionExpression: "#st = :inProgress AND userId = :sub",
      // current と status は DynamoDB の予約語なので、#cur・#st という別名で書く
      ExpressionAttributeNames: { "#cur": "current", "#st": "status" },
      ExpressionAttributeValues: {
        ":a": answers,
        ":f": flags,
        ":c": current,
        ":u": now.toISOString(),
        ":inProgress": "in_progress",
        ":sub": sub,
      },
    }),
  );

  return { savedAt: now.toISOString() };
};
