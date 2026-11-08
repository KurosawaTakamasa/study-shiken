/*
  ================================================================
  Lambda getQuestions：1問ずつモードの問題を返す（有料会員のみ）
  ================================================================
  だれが呼べるか：有料会員（ログインしていて、権利がある人）
  受け取るもの：絞り込みの条件（分野・細かい分野・難易度。どれも省略できる）
  返すもの：
    total     … 条件に合う問題の数
    counts    … そのうち、未解答・前回まちがえた・前回正解した の数
    questions … 出す順に、先頭から最大10問の本文と、それぞれの状況（正解・解説は含まない）

  ■ 出す順番
    その人の解答の記録（AnswerHistory）から、未解答 → 前回まちがえた → 前回正解した の順にします
    （計算は shared/single-mode.ts の orderForSingle）。10問を解き終えたら、画面がもう一度呼び、
    解いた結果を反映した順番で次の10問を受け取ります。

  ■ 対象
    プール全体（2026-11-08 開発者の決定）。有料会員は、すべての問題の本文と解説を見てよい人なので、
    権利の確認は「有料会員かどうか」だけです。
*/

import { orderForSingle, parseFilter, matchesFilter, SINGLE_BATCH_SIZE } from "../../../shared/single-mode";
import type { Schema } from "../../data/resource";
import { getBodies, listHistory, listQuestionMetas } from "../_lib/db";
import { requirePremium } from "../_lib/premium";

export const handler: Schema["getQuestions"]["functionHandler"] = async (event) => {
  // 最初に権利を確かめる（有料会員でなければ、ここでエラーになり、何も読まない）
  const sub = await requirePremium(event.identity);

  // 条件は画面から届いた値なので、決まった値かどうかを確かめてから使う
  const filter = parseFilter({
    category: event.arguments.category,
    subCategory: event.arguments.subCategory,
    difficulty: event.arguments.difficulty,
  });

  const [metas, history] = await Promise.all([listQuestionMetas(), listHistory(sub)]);
  const order = orderForSingle(
    metas.filter((q) => matchesFilter(q, filter)),
    history,
  );

  const first = order.slice(0, SINGLE_BATCH_SIZE);
  const bodies = await getBodies(first.map((x) => x.id));

  return {
    total: order.length,
    counts: {
      unanswered: order.filter((x) => x.progress === "unanswered").length,
      wrong: order.filter((x) => x.progress === "wrong").length,
      correct: order.filter((x) => x.progress === "correct").length,
    },
    questions: bodies.map((body, i) => ({ body, progress: first[i].progress })),
  };
};
