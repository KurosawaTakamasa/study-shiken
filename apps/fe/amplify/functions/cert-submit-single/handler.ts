/*
  ================================================================
  Lambda submitCertSingle：AWS 認定（CLF・SAA）の1問ずつのモードの採点（AWS-7。2026-12-02）
  ================================================================
  だれが呼べるか：ログインユーザー
  受け取るもの：試験の ID、問題の ID、選んだ記号の並び（["A"] や ["B","D"]）
  返すもの：正誤・あなたの解答・正解・解説

  ■ 記録を残す
    解答の記録（CertAnswerHistory。mode は "single"、受験の回に属さないので attemptId はなし）を書き、
    そのあとで連続学習日数（UserStats。試験をまたいで1つ）を更新します。
    1問ずつのモードはいつでもどの問題でも解けるので、解く前に問題文を受け取ったかどうかは確かめません
    （どの問題の正解も、1問ずつ解けば分かるしくみのため。AWS AI の submitAifSingle と同じ考え方）。
    問題は、受け取った試験の問題の中だけから探します（別の試験の問題の ID なら「見つかりません」）。
*/

import { randomUUID } from "node:crypto";

import { getExamSpec } from "@study-shiken/cert-core/exam-spec";
import { chosenText, gradeSet, parseAnswerMap } from "@study-shiken/cert-core/grading";

import type { Schema } from "../../data/resource";
import { getCertQuestion, requireExam, shapeOf } from "../_lib/cert";
import { putModelItem, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";
import { recordStudyDaySafely } from "../_lib/streak";

export const handler: Schema["submitCertSingle"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const exam = requireExam(event.arguments.exam);
  const q = getCertQuestion(exam, event.arguments.questionId);
  if (!q) throw new Error("問題が見つかりません");

  // 届いた解答は、形を確かめてから使う（選択肢の数を超える記号・重なりは捨てる）。
  // JSON の引数は文字列のまま届くことがあるので、まとまりの形（{ 問題ID: 解答 }）の文字列にしてから parseAnswerMap に渡す
  const raw = event.arguments.answer;
  const answers = parseAnswerMap(
    `{${JSON.stringify(q.id)}:${typeof raw === "string" ? raw : JSON.stringify(raw)}}`,
    shapeOf([q]),
  );
  if (!answers[q.id] || answers[q.id].length !== q.answerCount) {
    throw new Error(`選択肢を${q.answerCount}つ選んでください`);
  }
  const item = gradeSet(getExamSpec(exam), [q], answers).items[0];

  const now = new Date();
  await putModelItem(tableName("TABLE_CERT_ANSWER_HISTORY"), "CertAnswerHistory", {
    id: randomUUID(),
    exam,
    userId: sub,
    questionId: q.id,
    mode: "single",
    chosen: chosenText(item.selected) ?? undefined,
    correct: item.correct,
    answeredAt: now.toISOString(),
  });
  await recordStudyDaySafely(sub, now);
  return item;
};
