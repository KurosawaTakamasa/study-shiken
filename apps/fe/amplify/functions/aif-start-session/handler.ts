/*
  ================================================================
  Lambda startAifSession：AWS AI の解答セッションを作り、その回の問題文だけを返す（MX-7 後半）
  ================================================================
  だれが呼べるか：ログインユーザー（AppSync の認可ルールで止め、念のためここでも requireSub で確かめる）
  受け取るもの：回の ID（aif-mock-01 など）
  返すもの：セッションの ID・回の情報・開始と終了の時刻・問題文の並び（正解・解説は入れない）

  ■ 時刻はサーバーで決める
    開始の時刻と終了の時刻（deadline）は、画面から受け取らず、この Lambda が「サーバーの時刻」で決めます。
    画面から受け取ると、利用者が終了の時刻を好きなだけ先に延ばせてしまうためです（基本情報の startSession と同じ）。

  ■ どの回でも解ける
    ログインしている人は、すべての回を解けます（ゲストの範囲の決まりは、ログインしない人だけのもの）。
*/

import { randomUUID } from "node:crypto";

import type { Schema } from "../../data/resource";
import { aifQuestionsOf, getAifSet, toPublicQuestion } from "../_lib/aif";
import { putModelItem, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";

export const handler: Schema["startAifSession"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const set = getAifSet(event.arguments.setId);
  if (!set) throw new Error("回が見つかりません");

  const now = new Date();
  const session = {
    // randomUUID ＝ 推測されにくいランダムな ID。他人のセッションの ID を当てられないようにする
    id: randomUUID(),
    userId: sub,
    setId: set.id,
    startedAt: now.toISOString(),
    minutes: set.minutes,
    deadline: set.minutes === null ? null : new Date(now.getTime() + set.minutes * 60_000).toISOString(),
    answers: {},
    status: "in_progress",
  };
  // attribute_not_exists(id) ＝ 同じ id がまだないときだけ書く（万一 ID が重なっても上書きしない）
  await putModelItem(tableName("TABLE_AIF_SESSION"), "AifSession", session, "attribute_not_exists(id)");

  return {
    sessionId: session.id,
    set: { id: set.id, mode: set.mode, domain: set.domain, number: set.number, title: set.title },
    startedAt: session.startedAt,
    minutes: set.minutes,
    deadline: session.deadline,
    // 画面に送るのは問題文・選択肢・正解の数だけ（toPublicQuestion が正解・解説を取り除く）
    questions: aifQuestionsOf(set).map(toPublicQuestion),
  };
};
