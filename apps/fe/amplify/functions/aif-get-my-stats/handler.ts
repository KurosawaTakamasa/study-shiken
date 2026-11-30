/*
  ================================================================
  Lambda getAifMyStats：AWS AI のマイページの成績を返す（MX-7 後半）
  ================================================================
  だれが呼べるか：ログインユーザー（本人の分だけ。だれの分かは、画面から受け取らずに sub で決める）
  受け取るもの：なし
  返すもの：受験の履歴（新しい順）・分野別の正答率・苦手な分野・回ごとの最高の正答率・連続学習日数・
           1問ずつの記録（single。2026-11-30 開発者の依頼。docs/spec/10-multi-exam.md 9-17）

  集計そのものは packages/aif-core/src/my-stats.ts の summarizeMyStats・summarizeSingleStats（純粋な関数。単体テストあり）に任せ、
  このファイルは「DB から読む」だけを受け持ちます（受験の読み込みは _lib/aif-attempts.ts の listOwnAifAttempts。入口のマイページの
  getPortalOverview と同じ関数）。
  連続学習日数は、基本情報と同じ UserStats から読みます（試験をまたいで1つ。docs/spec/10-multi-exam.md 9-0）。

  ■ 1問ずつの記録
    1問ずつのモードの解答は、受験（AifAttempt）にはならず、解答の記録（AifAnswerHistory）に mode: "single" で残ります。
    そこで、本人の解答の記録を userId の索引で読み（_lib/aif.ts の listOwnAifHistory。1問ずつのモードの出題と同じ関数）、
    1問ずつの分だけを数えます。読むのは本人の行だけで（索引の検索の条件が「userId = 本人の sub」）、他人の記録は読みません。
    正解・解説は使いません（正誤の記録だけで足りる。CLAUDE.md のルール1）。
    出してよい問題の総数と、間違えた問題の分野・題は、Lambda に同梱した問題（allAifQuestions）から取ります。
*/

import { summarizeMyStats, summarizeSingleStats } from "@study-shiken/aif-core/my-stats";

import { jstDate } from "../../../shared/date";
import { displayStreak } from "../../../shared/streak";
import type { Schema } from "../../data/resource";
import { allAifQuestions, listOwnAifHistory } from "../_lib/aif";
import { listOwnAifAttempts } from "../_lib/aif-attempts";
import { requireSub } from "../_lib/identity";
import { readStreak } from "../_lib/streak";

export const handler: Schema["getAifMyStats"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  // 受験・連続学習日数・解答の記録を、同時に読む（Promise.all ＝ 全部が終わるのを待つ。順に待つより速い）
  const [attempts, streakState, history] = await Promise.all([
    listOwnAifAttempts(sub),
    readStreak(sub),
    listOwnAifHistory(sub),
  ]);
  // 同梱の問題から、集計に要る項目（ID・分野・題）だけを取り出す（正解・解説は渡さない）
  const pool = allAifQuestions().map((q) => ({ id: q.id, domain: q.domain, topic: q.topic }));
  return {
    ...summarizeMyStats(attempts),
    streak: displayStreak(streakState, jstDate(new Date())),
    single: summarizeSingleStats(history, pool),
  };
};
