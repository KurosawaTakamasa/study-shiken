/*
  ================================================================
  Lambda getSet：セットの問題本文を返す
  ================================================================
  だれが呼べるか：ゲスト・ログインユーザー（amplify/data/resource.ts の認可ルール）
  返すもの：セットの情報と、問題本文（出題順）。正解・解説は返さない。

  無料セットはだれにでも返し、有料セットは有料会員にだけ返します。
  権利の判定は、画面ではなくこの Lambda で毎回行います（CLAUDE.md の「絶対に守るルール」2）。
*/

import { canAccessSet } from "../../../shared/entitlement";
import type { Schema } from "../../data/resource";
import { getBodies, getEntitlement, getExamSet } from "../_lib/db";
import { subOf } from "../_lib/identity";

/**
 * handler ＝ Lambda が呼ばれたときに動く関数。
 * Schema["getSet"]["functionHandler"] という型を付けると、引数（event.arguments）と
 * 返り値の型が、data/resource.ts の定義と合っているかを TypeScript が確かめてくれます。
 */
export const handler: Schema["getSet"]["functionHandler"] = async (event) => {
  const set = await getExamSet(event.arguments.setId);
  if (!set) throw new Error("セットが見つかりません");

  // ゲストなら sub は null。権利の情報も読まない（ゲストは無料セットだけ）
  const sub = subOf(event.identity);
  const ent = sub ? await getEntitlement(sub) : null;
  if (!canAccessSet(set, ent, new Date())) {
    throw new Error("このセットは有料会員向けです");
  }

  return {
    id: set.id,
    title: set.title,
    mode: set.mode,
    minutes: set.minutes,
    isFree: set.isFree,
    bodies: await getBodies(set.questionIds),
  };
};
