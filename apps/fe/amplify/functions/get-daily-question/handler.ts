/*
  ================================================================
  Lambda getDailyQuestion：今日のおすすめ問題の本文を返す（M11）
  ================================================================
  だれが呼べるか：ゲスト・ログインユーザー
  受け取るもの：なし（だれの分かは、ログイン情報の sub で決める。ゲストは sub なし）
  返すもの：shared/daily-question.ts の DailyQuestionResponse
    （今日の日付、選んだ理由〈苦手分野から／範囲から〉、苦手分野の名前、問題の本文、今日すでに解いたか）

  ■ 選び方
    shared/daily-question.ts の chooseDailyQuestion に任せます（決まりはそちらの先頭の説明）。
    ここでは、そのための材料（範囲の問題・その人の解答の記録・全問題の分類）を DB から読むだけです。

  ■ 正解・解説は返さない
    この Lambda には、正解・解説のテーブル（QuestionKey）を読む権限を付けていません（amplify/backend.ts）。
    採点は、ログインした人は submitSingle、ゲストは submitDailyQuestion が行います（CLAUDE.md の「絶対に守るルール」1）。

  ■ 「今日」はサーバーの時計で決める
    画面から日付を受け取ると、日付を書き換えて別の日の問題（＝ゲストが採点できる問題）を探せてしまうので、
    日付はここで jstDate(new Date()) から求めます。
*/

import {
  chooseDailyQuestion,
  todayResultOf,
  type DailyQuestionResponse,
} from "../../../shared/daily-question";
import { jstDate } from "../../../shared/date";
import type { HistoryRow, QuestionMeta } from "../../../shared/single-mode";
import type { Schema } from "../../data/resource";
import { loadDailyPool } from "../_lib/daily-pool";
import { getBodies, listHistory, listQuestionMetas } from "../_lib/db";
import { subOf } from "../_lib/identity";

export const handler: Schema["getDailyQuestion"]["functionHandler"] = async (event) => {
  const sub = subOf(event.identity); // ゲストなら null
  const today = jstDate(new Date());

  /*
    材料を読む。ゲストは記録がないので、解答の記録と全問題の分類は読まない（範囲だけで決まるため）。
    範囲の問題は、ログインした人でも「記録が10問未満」「苦手分野に候補がない」ときに使うので、いつも読みます
    （セット3件を読むだけで、費用はごくわずか）。
  */
  let history: HistoryRow[] = [];
  let metas: QuestionMeta[] = [];
  if (sub) [history, metas] = await Promise.all([listHistory(sub), listQuestionMetas()]);
  const pool = await loadDailyPool();

  const pick = chooseDailyQuestion({ today, sub, history, metas, pool });
  if (!pick) throw new Error("今日のおすすめ問題を用意できませんでした。時間をおいて、もう一度開いてください。");

  const [question] = await getBodies([pick.questionId]);
  const response: DailyQuestionResponse = {
    date: today,
    reason: pick.reason,
    subCategory: pick.subCategory,
    question,
    todayResult: sub ? todayResultOf(history, pick.questionId, today) : null,
  };
  return response;
};
