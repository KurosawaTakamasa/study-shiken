/*
  ================================================================
  Lambda getCertMyStats：AWS 認定（CLF・SAA）のマイページの成績を返す（AWS-7。2026-12-02）
  ================================================================
  だれが呼べるか：ログインユーザー（本人の分だけ。だれの分かは、画面から受け取らずに sub で決める）
  受け取るもの：試験の ID
  返すもの：その試験の、受験の履歴（新しい順）・分野別の正答率・苦手な分野・回ごとの最高の正答率・連続学習日数・
           1問ずつの記録（single）

  集計そのものは packages/cert-core/src/my-stats.ts の summarizeMyStats・summarizeSingleStats（純粋な関数。単体テストあり）に任せ、
  このファイルは「DB から読む」だけを受け持ちます。受験の読み込みは _lib/cert-attempts.ts の listOwnCertAttempts
  （入口のマイページの getPortalOverview と同じ関数）。どちらも、受け取った試験の行だけを読みます（CLF のマイページに SAA の記録を混ぜない）。
  連続学習日数は、基本情報・AWS AI と同じ UserStats から読みます（試験をまたいで1つ）。
  正解・解説は使いません（正誤の記録だけで足りる。CLAUDE.md のルール1）。
*/

import { getExamSpec } from "@study-shiken/cert-core/exam-spec";
import { summarizeMyStats, summarizeSingleStats } from "@study-shiken/cert-core/my-stats";

import { jstDate } from "../../../shared/date";
import { displayStreak } from "../../../shared/streak";
import type { Schema } from "../../data/resource";
import { allCertQuestions, listOwnCertHistory, requireExam } from "../_lib/cert";
import { listOwnCertAttempts } from "../_lib/cert-attempts";
import { requireSub } from "../_lib/identity";
import { readStreak } from "../_lib/streak";

export const handler: Schema["getCertMyStats"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const exam = requireExam(event.arguments.exam);
  const spec = getExamSpec(exam);
  // 受験・連続学習日数・解答の記録を、同時に読む（Promise.all ＝ 全部が終わるのを待つ。順に待つより速い）
  const [attempts, streakState, history] = await Promise.all([
    listOwnCertAttempts(sub, exam),
    readStreak(sub),
    listOwnCertHistory(sub, exam),
  ]);
  // 同梱の問題から、集計に要る項目（ID・分野・題）だけを取り出す（正解・解説は渡さない）
  const pool = allCertQuestions(exam).map((q) => ({ id: q.id, domain: q.domain, topic: q.topic }));
  return {
    exam,
    ...summarizeMyStats(spec, attempts),
    streak: displayStreak(streakState, jstDate(new Date())),
    single: summarizeSingleStats(spec, history, pool),
  };
};
