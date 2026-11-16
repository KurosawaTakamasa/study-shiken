/*
  ================================================================
  Lambda getSet：セットの問題本文を返す
  ================================================================
  だれが呼べるか：ゲスト・ログインユーザー（amplify/data/resource.ts の認可ルール）
  返すもの：セットの情報と、問題本文（出題順）。正解・解説は返さない。

  2026-11-16 に有料プランをやめ、すべてのセットを無料にしました。
  ただし、ゲスト（ログインしていない人）に返すのは、模擬試験の第1〜3回と練習の第1〜5回だけです
  （shared/guest-access.ts の isGuestSet。開発者の決定）。それより後の回は、ログインしている人にだけ返します。
  画面でもログインの案内を出しますが、画面の表示は書き換えられるので、ここ（サーバー側）でも必ず確かめます
  （CLAUDE.md の「絶対に守るルール」2）。
  正解・解説は、ここでは返しません。採点したあと、採点の Lambda が返します（CLAUDE.md の「絶対に守るルール」1）。
*/

import { GUEST_LOGIN_REQUIRED_MESSAGE, isGuestSet } from "../../../shared/guest-access";
import type { Schema } from "../../data/resource";
import { getBodies, getExamSet } from "../_lib/db";
import { subOf } from "../_lib/identity";

/**
 * handler ＝ Lambda が呼ばれたときに動く関数。
 * Schema["getSet"]["functionHandler"] という型を付けると、引数（event.arguments）と
 * 返り値の型が、data/resource.ts の定義と合っているかを TypeScript が確かめてくれます。
 */
export const handler: Schema["getSet"]["functionHandler"] = async (event) => {
  const set = await getExamSet(event.arguments.setId);
  if (!set) throw new Error("セットが見つかりません");

  // ゲストなら sub は null。ゲストが解けない回なら、本文を読む前に断る
  if (!subOf(event.identity) && !isGuestSet(set)) throw new Error(GUEST_LOGIN_REQUIRED_MESSAGE);

  return {
    id: set.id,
    title: set.title,
    mode: set.mode,
    minutes: set.minutes,
    bodies: await getBodies(set.questionIds),
  };
};
