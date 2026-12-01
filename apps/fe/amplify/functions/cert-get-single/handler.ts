/*
  ================================================================
  Lambda getCertSingle：AWS 認定（CLF・SAA）の1問ずつのモードの問題を選ぶ（AWS-7。2026-12-02）
  ================================================================
  だれが呼べるか：ログインユーザー（解いた記録を本人と結びつけて残すモードなので、ログインが必要）
  受け取るもの：試験の ID、分野の一覧（domains：例 [1, 3]。省略したらすべての分野）、出し方（order。省略したらおすすめ順）
    出し方：recommended（未解答 → 間違えた → 正解した）・random（ランダム）・unanswered（未解答だけ）・wrong（間違えた問題だけ）
    分野の一覧・出し方は、packages/cert-core の parseDomainList・parseOrder が1つずつ確かめます
    （画面から届く値は書き換えられるので、サーバー側で必ず確かめる。CLAUDE.md の「絶対に守るルール」2）。
    AWS AI にある古い引数（domain：1つの番号）は、新しいサイトには古い画面がないので持たせていません。
  返すもの：出す問題（最大10問。問題文だけ）と、範囲の問題の数の内訳（まだ解いていない・前に間違えた・前に正解した）、
    分野ごとの問題の数（domainCounts。画面のチェックの枠の横に出す）

  出す順番は packages/cert-core/src/single.ts の pickSingle（純粋な関数。単体テストあり）が決めます。
  解いた記録は、その試験の分だけを読みます（_lib/cert.ts の listOwnCertHistory。exam で絞る）。
  正解・解説は返しません（採点は submitCertSingle。CLAUDE.md のルール1）。
*/

import { getExamSpec } from "@study-shiken/cert-core/exam-spec";
import { countByDomain, parseDomainList, parseOrder, pickSingle, SINGLE_BATCH } from "@study-shiken/cert-core/single";

import type { Schema } from "../../data/resource";
import { allCertQuestions, getCertQuestion, listOwnCertHistory, requireExam, toPublicQuestion } from "../_lib/cert";
import { requireSub } from "../_lib/identity";

export const handler: Schema["getCertSingle"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const exam = requireExam(event.arguments.exam);
  const spec = getExamSpec(exam);

  // 分野の一覧。省略ならすべて。空・知らない番号・長すぎる一覧は断る
  const rawList = event.arguments.domains;
  const domains = rawList === null || rawList === undefined ? null : parseDomainList(spec, rawList);
  if (rawList !== null && rawList !== undefined && domains === null) throw new Error("分野の指定が正しくありません");
  // 出し方も、知っている値だけを受け付ける（画面から届く値は書き換えられるため）
  const order = parseOrder(event.arguments.order);
  if (order === null) throw new Error("出し方の指定が正しくありません");

  const history = await listOwnCertHistory(sub, exam);
  const pool = allCertQuestions(exam).map((q) => ({ id: q.id, domain: q.domain }));
  const { ids, counts } = pickSingle(pool, history, domains, SINGLE_BATCH, order);
  return {
    counts,
    domainCounts: countByDomain(spec, pool),
    // pickSingle は pool の中の ID だけを返すので、getCertQuestion が null になることはない
    questions: ids.map((id) => toPublicQuestion(getCertQuestion(exam, id)!)),
  };
};
