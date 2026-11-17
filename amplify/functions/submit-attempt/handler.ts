/*
  ================================================================
  Lambda submitAttempt：ログインユーザーの解答を採点し、結果を保存する
  ================================================================
  だれが呼べるか：ログインユーザー（本人のセッションだけ）
  受け取るもの：セッションID、解答（省略できる）、見直しチェック（省略できる）
  返すもの：受験ID（attemptId）、採点結果、問題本文、正解・解説、締め切りを過ぎていたか

  ■ どの問題を採点するか
    画面から問題IDの一覧は受け取らず、セッションに保存されたセットIDから決めます。
    受け取ってしまうと、好きな問題の正解を聞き出せてしまうためです（02-data-model.md 2-4）。

  ■ 締め切り（shared/session-time.ts の decideSubmission）
    締め切り（終了時刻＋猶予30秒）までに届いた → 送られた解答で採点する
    過ぎてから届いた → 拒否はせず、送られた解答は使わずに、保存済みの解答で採点する
    すでに提出済み → 断る（2回目の提出）

  ■ 保存は「全部まとめて」行う（トランザクション）
    セッションを「提出済み」にする書き換え・受験結果（Attempt）・問題ごとの記録（AnswerHistory）を、
    TransactWrite（全部成功するか、全部やめるかのどちらかになる書き込み）で保存します。
    途中で失敗して「提出済みなのに結果がない」状態にならないようにするためです。
    また、セッションの書き換えに「まだ解答中なら」という条件を付けているので、
    同時に2回提出されても、成功するのは1回だけです。

  ■ 連続学習日数（M11）
    保存が成功したあとに、UserStats の連続学習日数を更新します（_lib/streak.ts）。
    トランザクションに入れないのは、連続日数の更新に失敗しても、提出そのものは成功にしたいからです
    （連続日数はおまけの表示で、本体は受験結果のため）。
*/

import { randomUUID } from "node:crypto";

import { TransactWriteCommand } from "@aws-sdk/lib-dynamodb";

import { parseAnswers, parseFlags } from "../../../shared/answers";
import { decideSubmission, serverDurationSec } from "../../../shared/session-time";
import type { Schema } from "../../data/resource";
import { ddb, getBodies, getExamSet, getKeys, getOwnSession, tableName } from "../_lib/db";
import { gradeSet } from "../_lib/grading";
import { requireSub } from "../_lib/identity";
import { recordStudyDaySafely } from "../_lib/streak";

export const handler: Schema["submitAttempt"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const now = new Date();

  const session = await getOwnSession(event.arguments.sessionId, sub);
  if (!session) throw new Error("セッションが見つかりません");

  const set = await getExamSet(session.setId);
  if (!set) throw new Error("セットが見つかりません");

  const bodies = await getBodies(set.questionIds);
  const optionCounts = bodies.map((b) => b.optionCount);

  // 送られてきた解答は、形を確かめてから使う（省略されたら undefined のまま）
  const sentAnswers =
    event.arguments.answers === null || event.arguments.answers === undefined
      ? undefined
      : parseAnswers(event.arguments.answers, optionCounts);
  const decision = decideSubmission(session, sentAnswers, now);
  if (!decision.ok) throw new Error("このセッションは提出済みです");

  // 見直しチェックは採点に使わない。締め切り前に送られてきたときだけ、記録として保存する
  const flags =
    !decision.late && event.arguments.flags !== null && event.arguments.flags !== undefined
      ? parseFlags(event.arguments.flags, bodies.length)
      : session.flags;

  const keys = await getKeys(set.questionIds);
  const result = gradeSet(set.mode, bodies, keys, decision.answers);
  const durationSec = serverDurationSec(session.startedAt, session.minutes, now);

  const attemptId = randomUUID();
  const nowIso = now.toISOString();
  const model = (typename: string) => ({ createdAt: nowIso, updatedAt: nowIso, __typename: typename });

  await ddb.send(
    new TransactWriteCommand({
      TransactItems: [
        {
          // セッションを「提出済み」にする。まだ解答中のときだけ（2回目の提出はここで失敗する）
          Update: {
            TableName: tableName("TABLE_EXAM_SESSION"),
            Key: { id: session.id },
            UpdateExpression: "SET #st = :submitted, answers = :a, flags = :f, updatedAt = :u",
            ConditionExpression: "#st = :inProgress AND userId = :sub",
            ExpressionAttributeNames: { "#st": "status" },
            ExpressionAttributeValues: {
              ":submitted": "submitted",
              ":inProgress": "in_progress",
              ":a": decision.answers,
              ":f": flags,
              ":u": nowIso,
              ":sub": sub,
            },
          },
        },
        {
          Put: {
            TableName: tableName("TABLE_ATTEMPT"),
            Item: {
              id: attemptId,
              userId: sub,
              setId: set.id,
              mode: set.mode,
              correctCount: result.correctCount,
              total: result.total,
              score: result.score,
              durationSec,
              byCategory: result.byCategory,
              late: decision.late,
              submittedAt: nowIso,
              ...model("Attempt"),
            },
          },
        },
        ...result.questions.map((q) => ({
          Put: {
            TableName: tableName("TABLE_ANSWER_HISTORY"),
            Item: {
              id: randomUUID(),
              userId: sub,
              questionId: q.questionId,
              attemptId,
              mode: set.mode,
              chosen: q.chosen,
              correct: q.correct,
              answeredAt: nowIso,
              overcome: false,
              ...model("AnswerHistory"),
            },
          },
        })),
      ],
    }),
  );

  // 今日学習したことを記録する（連続学習日数。上の保存が成功したときだけここまで来る）
  await recordStudyDaySafely(sub, now);

  return {
    attemptId,
    late: decision.late,
    setId: set.id,
    title: set.title,
    result,
    bodies,
    keys,
    durationSec,
    submittedAt: nowIso,
  };
};
