/*
  ================================================================
  Lambda submitAifSingle：AWS AI の1問ずつのモードの採点（2026-11-29）
  ================================================================
  だれが呼べるか：ログインユーザー
  受け取るもの：問題の ID、選んだ記号の並び（["A"] や ["B","D"]）
  返すもの：正誤・あなたの解答・正解・解説

  ■ 記録を残す
    解答の記録（AifAnswerHistory。mode は "single"、受験の回に属さないので attemptId はなし）を書き、
    そのあとで連続学習日数（UserStats。試験をまたいで1つ）を更新します。
    1問ずつのモードはいつでもどの問題でも解けるので、解く前に問題文を受け取ったかどうかは確かめません
    （どの問題の正解も、1問ずつ解けば分かるしくみのため。基本情報の submitSingle と同じ考え方）。
*/

import { randomUUID } from "node:crypto";

import { chosenText, gradeSet, parseAnswerMap } from "@study-shiken/aif-core/grading";

import type { Schema } from "../../data/resource";
import { getAifQuestion } from "../_lib/aif";
import { putModelItem, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";
import { recordStudyDaySafely } from "../_lib/streak";

export const handler: Schema["submitAifSingle"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const q = getAifQuestion(event.arguments.questionId);
  if (!q) throw new Error("問題が見つかりません");

  // 届いた解答は、形を確かめてから使う（選択肢の数を超える記号・重なりは捨てる）。
  // JSON の引数は文字列のまま届くことがあるので、まとまりの形（{ 問題ID: 解答 }）の文字列にしてから parseAnswerMap に渡す
  const raw = event.arguments.answer;
  const answers = parseAnswerMap(
    `{${JSON.stringify(q.id)}:${typeof raw === "string" ? raw : JSON.stringify(raw)}}`,
    [{ id: q.id, choiceCount: q.choices.length }],
  );
  if (!answers[q.id] || answers[q.id].length !== q.answerCount) {
    throw new Error(`選択肢を${q.answerCount}つ選んでください`);
  }
  const item = gradeSet([q], answers).items[0];

  const now = new Date();
  await putModelItem(tableName("TABLE_AIF_ANSWER_HISTORY"), "AifAnswerHistory", {
    id: randomUUID(),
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
