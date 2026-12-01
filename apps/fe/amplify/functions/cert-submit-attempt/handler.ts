/*
  ================================================================
  Lambda submitCertAttempt：AWS 認定（CLF・SAA）の解答を採点し、結果を保存して、正解・解説を返す（AWS-7。2026-12-02）
  ================================================================
  だれが呼べるか：ログインユーザー（本人のセッションだけ）
  受け取るもの：セッションの ID、解答（省略できる。省略したら途中保存の解答で採点する）
  返すもの：受験の ID・締め切りを過ぎていたか・正答率・合格の目安に届いたか・分野別の成績・問題ごとの正誤と正解・解説

  AWS AI の submitAifAttempt と同じ流れです。採点は packages/cert-core の gradeSet に試験の設定（ExamSpec）を渡して行います
  （分野の数・合格の目安が試験ごとに違うため）。

  ■ どの問題を採点するか
    画面から問題の ID の一覧も試験の ID も受け取らず、セッションに保存した試験の ID と回の ID から決めます。
    受け取ってしまうと、好きな問題の正解を聞き出せてしまうためです。

  ■ 保存は「全部まとめて」行う（トランザクション）
    セッションを「提出済み」にする書き換え・受験の結果（CertAttempt）・問題ごとの記録（CertAnswerHistory）を、
    TransactWrite（全部成功するか、全部やめるかのどちらかになる書き込み）で保存します。
    途中で失敗して「提出済みなのに結果がない」状態にならないようにするためです。
    セッションの書き換えに「まだ解答中なら」という条件を付けているので、同時に2回提出されても、成功するのは1回だけです。
    TransactWrite は1回に100件までなので、模擬試験（65問）でも 65 + 2 = 67 件で収まります。

  ■ 連続学習日数
    保存が成功したあとに、UserStats の連続学習日数を更新します（試験をまたいで1つ）。
    失敗しても提出は成功にします（連続日数はおまけの表示で、本体は受験の結果のため）。
*/

import { randomUUID } from "node:crypto";

import { TransactWriteCommand } from "@aws-sdk/lib-dynamodb";
import { getExamSpec } from "@study-shiken/cert-core/exam-spec";
import { chosenText, gradeSet, parseAnswerMap } from "@study-shiken/cert-core/grading";
import { decideSubmission, durationSec } from "@study-shiken/cert-core/session";

import type { Schema } from "../../data/resource";
import { certQuestionsOf, getCertSet, getOwnCertSession, shapeOf } from "../_lib/cert";
import { ddb, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";
import { recordStudyDaySafely } from "../_lib/streak";

export const handler: Schema["submitCertAttempt"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const now = new Date();

  const session = await getOwnCertSession(event.arguments.sessionId, sub);
  if (!session) throw new Error("セッションが見つかりません");
  const exam = session.exam;
  const set = getCertSet(exam, session.setId);
  if (!set) throw new Error("回が見つかりません");

  const questions = certQuestionsOf(exam, set);
  const shape = shapeOf(questions);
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

  const result = gradeSet(getExamSpec(exam), questions, decision.answers);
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
            TableName: tableName("TABLE_CERT_SESSION"),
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
            TableName: tableName("TABLE_CERT_ATTEMPT"),
            Item: {
              id: attemptId,
              exam,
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
              ...model("CertAttempt"),
            },
          },
        },
        ...result.items.map((item) => ({
          Put: {
            TableName: tableName("TABLE_CERT_ANSWER_HISTORY"),
            Item: {
              id: randomUUID(),
              exam,
              userId: sub,
              questionId: item.id,
              attemptId,
              mode: set.mode,
              chosen: chosenText(item.selected) ?? undefined, // 選んでいなければ項目を作らない
              correct: item.correct,
              answeredAt: nowIso,
              ...model("CertAnswerHistory"),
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
    exam,
    late: decision.late,
    setId: set.id,
    title: set.title,
    mode: set.mode,
    durationSec: spent,
    correct: result.correct,
    total: result.total,
    rate: result.rate,
    passed: result.passed,
    byDomain: result.byDomain,
    items: result.items,
  };
};
