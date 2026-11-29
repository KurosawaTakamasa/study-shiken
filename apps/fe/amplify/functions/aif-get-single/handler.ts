/*
  ================================================================
  Lambda getAifSingle：AWS AI の1問ずつのモードの問題を選ぶ（2026-11-29）
  ================================================================
  だれが呼べるか：ログインユーザー（解いた記録を本人と結びつけて残すモードなので、ログインが必要）
  受け取るもの：分野（1〜5。省略したらすべての分野）
  返すもの：出す問題（最大10問。問題文だけ）と、範囲の問題の数の内訳（まだ解いていない・前に間違えた・前に正解した）

  出す順番は packages/aif-core/src/single.ts の pickSingle（純粋な関数。単体テストあり）が決めます。
  正解・解説は返しません（採点は submitAifSingle。CLAUDE.md のルール1）。
*/

import { parseDomain } from "@study-shiken/aif-core/domains";
import { pickSingle, SINGLE_BATCH } from "@study-shiken/aif-core/single";

import type { Schema } from "../../data/resource";
import { allAifQuestions, getAifQuestion, listOwnAifHistory, toPublicQuestion } from "../_lib/aif";
import { requireSub } from "../_lib/identity";

export const handler: Schema["getAifSingle"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const raw = event.arguments.domain;
  // 分野は 1〜5 だけ受け付ける（空ならすべての分野）
  const domain = raw === null || raw === undefined ? null : parseDomain(raw);
  if (raw !== null && raw !== undefined && domain === null) throw new Error("分野の指定が正しくありません");

  const history = await listOwnAifHistory(sub);
  const { ids, counts } = pickSingle(
    allAifQuestions().map((q) => ({ id: q.id, domain: q.domain })),
    history,
    domain,
    SINGLE_BATCH,
  );
  return { counts, questions: ids.map((id) => toPublicQuestion(getAifQuestion(id)!)) };
};
