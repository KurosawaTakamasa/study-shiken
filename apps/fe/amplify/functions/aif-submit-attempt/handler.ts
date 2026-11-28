/*
  ================================================================
  Lambda submitAifAttempt：AWS AI の解答を採点し、結果を保存して、正解・解説を返す（MX-7 後半）
  ================================================================
  だれが呼べるか：ログインユーザー（本人のセッションだけ）
  受け取るもの：セッションの ID、解答（省略できる。省略したら途中保存の解答で採点する）
  返すもの：受験の ID・締め切りを過ぎていたか・正答率・分野別の成績・問題ごとの正誤と正解・解説

  ■ どの問題を採点するか
    画面から問題の ID の一覧は受け取らず、セッションに保存した回の ID から決めます。
    受け取ってしまうと、好きな問題の正解を聞き出せてしまうためです（基本情報の submitAttempt と同じ）。

  ■ 保存は「全部まとめて」行う（トランザクション）
    セッションを「提出済み」にする書き換え・受験の結果（AifAttempt）・問題ごとの記録（AifAnswerHistory）を、
    TransactWrite（全部成功するか、全部やめるかのどちらかになる書き込み）で保存します。
    途中で失敗して「提出済みなのに結果がない」状態にならないようにするためです。
    セッションの書き換えに「まだ解答中なら」という条件を付けているので、同時に2回提出されても、成功するのは1回だけです。
    TransactWrite は1回に100件までなので、模擬試験（65問）でも 65 + 2 = 67 件で収まります。

  ■ 連続学習日数
    保存が成功したあとに、UserStats の連続学習日数を更新します（基本情報と同じ _lib/streak.ts。試験をまたいで1つ。
    docs/spec/10-multi-exam.md 9-0）。失敗しても提出は成功にします（連続日数はおまけの表示で、本体は受験の結果のため）。
*/

import { randomUUID } from "node:crypto";

import { TransactWriteCommand } from "@aws-sdk/lib-dynamodb";
import { chosenText, gradeSet, parseAnswerMap } from "@study-shiken/aif-core/grading";
import { decideSubmission, durationSec } from "@study-shiken/aif-core/session";

import type { Schema } from "../../data/resource";
import { aifQuestionsOf, getAifSet, getOwnAifSession } from "../_lib/aif";
import { ddb, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";
import { recordStudyDaySafely } from "../_lib/streak";

export const handler: Schema["submitAifAttempt"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const now = new Date();

  const session = await getOwnAifSession(event.arguments.sessionId, sub);
  if (!session) throw new Error("セッションが見つかりません");
  const set = getAifSet(session.setId);
  if (!set) throw new Error("回が見つかりません");

  const questions = aifQuestionsOf(set);
  const shape = questions.map((q) => ({ id: q.id, choiceCount: q.choices.length }));
  // 送られてきた解答も、途中保存の解答も、形を確かめてから使う（DB の値も、古い形が残っているかもしれないため）
  const sent =
    event.arguments.answers === null || event.arguments.answers === undefined
      ? undefined
      : parseAnswerMap(event.arguments.answers, shape);
  const decision = decideSubmission(
    { status: session.status, deadline: session.deadline, answers: parseAnswerMap(session.answers, shape) },
    sent,
    now,
  );
  if (!decision.ok) throw new Error("このセッションは提出済みです");

  const result = gradeSet(questions, decision.answers);
  const byDomain = result.byDomain.map(({ domain, correct, total }) => ({ domain, correct, total }));
  const spent = durationSec(session.startedAt, session.minutes, now);

  const attemptId = randomUUID();
  const nowIso = now.toISOString();
  // Amplify Data のモデルとして読めるように、Lambda が直接書くときも作成・更新の時刻とモデルの名前を付ける（_lib/db.ts の putModelItem と同じ）
  const model = (typename: string) => ({ createdAt: nowIso, updatedAt: nowIso, __typename: typename });

  await ddb.send(
    new TransactWriteCommand({
      TransactItems: [
        {
          // セッションを「提出済み」にする。まだ解答中のときだけ（2回目の提出はここで失敗する）
          Update: {
            TableName: tableName("TABLE_AIF_SESSION"),
            Key: { id: session.id },
            UpdateExpression: "SET #st = :submitted, answers = :a, updatedAt = :u",
            ConditionExpression: "#st = :inProgress AND userId = :sub",
            ExpressionAttributeNames: { "#st": "status" },
            ExpressionAttributeValues: {
              ":submitted": "submitted",
              ":inProgress": "in_progress",
              ":a": decision.answers,
              ":u": nowIso,
              ":sub": sub,
            },
          },
        },
        {
          Put: {
            TableName: tableName("TABLE_AIF_ATTEMPT"),
            Item: {
              id: attemptId,
              userId: sub,
              setId: set.id,
              mode: set.mode,
              correctCount: result.correct,
              total: result.total,
              rate: result.rate,
              durationSec: spent,
              byDomain,
              late: decision.late,
              submittedAt: nowIso,
              ...model("AifAttempt"),
            },
          },
        },
        ...result.items.map((item) => ({
          Put: {
            TableName: tableName("TABLE_AIF_ANSWER_HISTORY"),
            Item: {
              id: randomUUID(),
              userId: sub,
              questionId: item.id,
              attemptId,
              mode: set.mode,
              chosen: chosenText(item.selected) ?? undefined, // 選んでいなければ項目を作らない
              correct: item.correct,
              answeredAt: nowIso,
              ...model("AifAnswerHistory"),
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
    durationSec: spent,
    correct: result.correct,
    total: result.total,
    rate: result.rate,
    byDomain: result.byDomain,
    items: result.items,
  };
};
