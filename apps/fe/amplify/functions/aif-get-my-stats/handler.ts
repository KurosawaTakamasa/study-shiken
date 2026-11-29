/*
  ================================================================
  Lambda getAifMyStats：AWS AI のマイページの成績を返す（MX-7 後半）
  ================================================================
  だれが呼べるか：ログインユーザー（本人の分だけ。だれの分かは、画面から受け取らずに sub で決める）
  受け取るもの：なし
  返すもの：受験の履歴（新しい順）・分野別の正答率・苦手な分野・回ごとの最高の正答率・連続学習日数

  集計そのものは packages/aif-core/src/my-stats.ts の summarizeMyStats（純粋な関数。単体テストあり）に任せ、
  このファイルは「DB から読む」だけを受け持ちます（受験の読み込みは _lib/aif-attempts.ts の listOwnAifAttempts。入口のマイページの
  getPortalOverview と同じ関数）。
  連続学習日数は、基本情報と同じ UserStats から読みます（試験をまたいで1つ。docs/spec/10-multi-exam.md 9-0）。
*/

import { summarizeMyStats } from "@study-shiken/aif-core/my-stats";

import { jstDate } from "../../../shared/date";
import { displayStreak } from "../../../shared/streak";
import type { Schema } from "../../data/resource";
import { listOwnAifAttempts } from "../_lib/aif-attempts";
import { requireSub } from "../_lib/identity";
import { readStreak } from "../_lib/streak";

export const handler: Schema["getAifMyStats"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const [attempts, streakState] = await Promise.all([listOwnAifAttempts(sub), readStreak(sub)]);
  return {
    ...summarizeMyStats(attempts),
    streak: displayStreak(streakState, jstDate(new Date())),
  };
};
