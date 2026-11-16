/*
  ================================================================
  Lambda getSet：セットの問題本文を返す
  ================================================================
  だれが呼べるか：ゲスト・ログインユーザー（amplify/data/resource.ts の認可ルール）
  返すもの：セットの情報と、問題本文（出題順）。正解・解説は返さない。

  2026-11-16 に有料プランをやめ、すべてのセットを無料にしたので、どのセットもだれにでも（ゲストにも）返します。
  正解・解説は、ここでは返しません。採点したあと、採点の Lambda が返します（CLAUDE.md の「絶対に守るルール」1）。
*/

import type { Schema } from "../../data/resource";
import { getBodies, getExamSet } from "../_lib/db";

/**
 * handler ＝ Lambda が呼ばれたときに動く関数。
 * Schema["getSet"]["functionHandler"] という型を付けると、引数（event.arguments）と
 * 返り値の型が、data/resource.ts の定義と合っているかを TypeScript が確かめてくれます。
 */
export const handler: Schema["getSet"]["functionHandler"] = async (event) => {
  const set = await getExamSet(event.arguments.setId);
  if (!set) throw new Error("セットが見つかりません");

  return {
    id: set.id,
    title: set.title,
    mode: set.mode,
    minutes: set.minutes,
    bodies: await getBodies(set.questionIds),
  };
};
