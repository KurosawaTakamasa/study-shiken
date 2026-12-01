/*
  ================================================================
  Lambda getAifSingle：AWS AI の1問ずつのモードの問題を選ぶ（2026-11-29）
  ================================================================
  だれが呼べるか：ログインユーザー（解いた記録を本人と結びつけて残すモードなので、ログインが必要）
  受け取るもの：分野（domain：1〜5。省略したらすべての分野）と、出し方（order。省略したらおすすめ順。2026-11-29）
    分野の一覧（domains：例 [1, 3]。2026-12-01 UI の見直し）でも絞れる。画面のチェックの枠で、分野をいくつでも選べるようにしたため。
    一覧の中身は parseDomainList が1つずつ確かめる（画面から届く値は書き換えられるので、サーバー側で必ず確かめる。
    CLAUDE.md の「絶対に守るルール」2）。domain と domains の両方が来たら、両方に入る分野だけにする（「かつ」）
    出し方：recommended（未解答 → 間違えた → 正解した）・random（ランダム）・unanswered（未解答だけ）・wrong（間違えた問題だけ）
  返すもの：出す問題（最大10問。問題文だけ）と、範囲の問題の数の内訳（まだ解いていない・前に間違えた・前に正解した）、
    分野ごとの問題の数（domainCounts。2026-12-01。画面のチェックの枠の横に出す。分野の数だけで、正解・解説には関係しない）

  出す順番は packages/aif-core/src/single.ts の pickSingle（純粋な関数。単体テストあり）が決めます。
  正解・解説は返しません（採点は submitAifSingle。CLAUDE.md のルール1）。
*/

import { parseDomain } from "@study-shiken/aif-core/domains";
import { countByDomain, parseDomainList, parseOrder, pickSingle, SINGLE_BATCH } from "@study-shiken/aif-core/single";

import type { Schema } from "../../data/resource";
import { allAifQuestions, getAifQuestion, listOwnAifHistory, toPublicQuestion } from "../_lib/aif";
import { requireSub } from "../_lib/identity";

export const handler: Schema["getAifSingle"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const raw = event.arguments.domain;
  // 分野は 1〜5 だけ受け付ける（空ならすべての分野）
  const domain = raw === null || raw === undefined ? null : parseDomain(raw);
  if (raw !== null && raw !== undefined && domain === null) throw new Error("分野の指定が正しくありません");
  // 分野の一覧（2026-12-01）。省略ならすべて。空・知らない番号・長すぎる一覧は断る
  const rawList = event.arguments.domains;
  const domainList = rawList === null || rawList === undefined ? null : parseDomainList(rawList);
  if (rawList !== null && rawList !== undefined && domainList === null) throw new Error("分野の指定が正しくありません");
  // 2つの条件を1つにまとめる（両方あれば、両方に入る分野だけ）
  const scope =
    domain === null ? domainList : domainList === null ? domain : domainList.filter((d) => d === domain);
  // 出し方も、知っている値だけを受け付ける（画面から届く値は書き換えられるため）
  const order = parseOrder(event.arguments.order);
  if (order === null) throw new Error("出し方の指定が正しくありません");

  const history = await listOwnAifHistory(sub);
  const pool = allAifQuestions().map((q) => ({ id: q.id, domain: q.domain }));
  const { ids, counts } = pickSingle(
    pool,
    history,
    scope,
    SINGLE_BATCH,
    order,
  );
  return {
    counts,
    domainCounts: countByDomain(pool),
    questions: ids.map((id) => toPublicQuestion(getAifQuestion(id)!)),
  };
};
