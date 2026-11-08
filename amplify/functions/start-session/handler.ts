/*
  ================================================================
  Lambda startSession：ログインユーザーの解答セッションを作る
  ================================================================
  だれが呼べるか：ログインユーザー
  受け取るもの：セットID、試験時間（分。空なら制限なし）
  返すもの：セッションID、終了時刻、問題本文など（解答画面を始めるのに必要なもの）

  終了時刻（deadline）は、画面から受け取らず、この Lambda が「サーバーの時刻」で決めます。
  画面から受け取ると、利用者が終了時刻を好きなだけ先に延ばせてしまうためです（02-data-model.md 2-7）。
*/

import { randomUUID } from "node:crypto";

import { canAccessSet } from "../../../shared/entitlement";
import { TIME_OPTIONS } from "../../../shared/exam-session";
import type { Schema } from "../../data/resource";
import { getBodies, getEntitlement, getExamSet, putModelItem, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";

export const handler: Schema["startSession"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const { setId } = event.arguments;
  const minutes = event.arguments.minutes ?? null; // 空（null・undefined）なら制限なし

  const set = await getExamSet(setId);
  if (!set) throw new Error("セットが見つかりません");
  if (!canAccessSet(set, await getEntitlement(sub), new Date())) {
    throw new Error("このセットは有料会員向けです");
  }

  // 試験時間は、開始画面の選択肢（標準の時間か TIME_OPTIONS）にあるものだけ受け付ける
  const allowed = new Set<number | null>([set.minutes, ...TIME_OPTIONS]);
  if (!allowed.has(minutes)) throw new Error("試験時間の指定が正しくありません");

  const now = new Date();
  const session = {
    // randomUUID ＝ 推測されにくいランダムな ID。他人のセッションIDを当てられないようにする
    id: randomUUID(),
    userId: sub,
    setId: set.id,
    mode: set.mode,
    startedAt: now.toISOString(),
    minutes,
    deadline: minutes === null ? null : new Date(now.getTime() + minutes * 60 * 1000).toISOString(),
    answers: set.questionIds.map(() => null),
    flags: set.questionIds.map(() => false),
    current: 0,
    status: "in_progress",
  };
  // attribute_not_exists(id) ＝ 同じ id がまだないときだけ書く（万一 ID が重なっても上書きしない）
  await putModelItem(tableName("TABLE_EXAM_SESSION"), "ExamSession", session, "attribute_not_exists(id)");

  return {
    sessionId: session.id,
    setId: set.id,
    title: set.title,
    mode: set.mode,
    startedAt: session.startedAt,
    minutes,
    deadline: session.deadline,
    answers: session.answers,
    flags: session.flags,
    current: 0,
    bodies: await getBodies(set.questionIds),
  };
};
