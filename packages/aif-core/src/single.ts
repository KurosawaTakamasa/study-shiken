/*
  ================================================================
  1問ずつのモード（AWS AI プラクティショナー）：どの問題から出すか
  ================================================================
  ログインした人が、1問ずつ解いて、すぐに正解・解説を見るモードです（2026-11-29 開発者の依頼）。
  基本情報の1問ずつのモード（apps/fe/shared/single-mode.ts）と同じ考え方で、出す順番を決めます。
    1. まだ解いたことのない問題
    2. 最後に解いたときに間違えた問題
    3. 最後に解いたときに正解した問題（古く解いたものから）
  同じグループの中は、問題の ID の順にします（毎回同じ順になり、テストで確かめやすいため）。
  「最後に解いたとき」は、模擬試験・練習・1問ずつのどこで解いた記録も使います（AifAnswerHistory）。

  DB に触れない純粋な関数なので、single.test.ts で単体テストしています。
*/

import type { DomainId } from "./types";

/** 1問ずつのモードで、一度に返す問題の数 */
export const SINGLE_BATCH = 10;

/** 解答の記録（集計に使う項目だけ） */
export type HistoryRow = { questionId: string; correct: boolean; answeredAt: string };

/** 問題ごとの「最後に解いたとき」の記録 */
export type LastResult = { correct: boolean; answeredAt: string };

/**
 * 解答の記録から、問題ごとに「最後に解いたとき」の記録を取り出す。
 *
 * @param history 本人の解答の記録（並び順は問わない）
 * @returns 問題の ID → 最後の記録
 */
export function lastResults(history: readonly HistoryRow[]): Map<string, LastResult> {
  const map = new Map<string, LastResult>();
  for (const h of history) {
    const cur = map.get(h.questionId);
    if (!cur || h.answeredAt > cur.answeredAt) map.set(h.questionId, { correct: h.correct, answeredAt: h.answeredAt });
  }
  return map;
}

/** 1問ずつのモードの問題の数の内訳（画面に出す） */
export type SingleCounts = { total: number; unanswered: number; wrong: number; correct: number };

/**
 * 1問ずつのモードで出す問題の ID を、出す順に選ぶ。
 *
 * @param pool 出してよい問題（ID と分野）
 * @param history 本人の解答の記録
 * @param domain 分野で絞るなら分野の番号。null ならすべての分野
 * @param limit 返す数（ふつうは SINGLE_BATCH）
 * @returns 出す問題の ID の並びと、絞り込んだ範囲の問題の数の内訳
 */
export function pickSingle(
  pool: readonly { id: string; domain: DomainId }[],
  history: readonly HistoryRow[],
  domain: DomainId | null,
  limit: number = SINGLE_BATCH,
): { ids: string[]; counts: SingleCounts } {
  const last = lastResults(history);
  const inScope = pool.filter((q) => domain === null || q.domain === domain).map((q) => q.id).sort();
  const unanswered = inScope.filter((id) => !last.has(id));
  const wrong = inScope.filter((id) => last.get(id)?.correct === false);
  // 正解した問題は、古く解いたものから（しばらく解いていない問題を先に復習する）
  const correct = inScope
    .filter((id) => last.get(id)?.correct === true)
    .sort((a, b) => last.get(a)!.answeredAt.localeCompare(last.get(b)!.answeredAt) || a.localeCompare(b));
  return {
    ids: [...unanswered, ...wrong, ...correct].slice(0, limit),
    counts: { total: inScope.length, unanswered: unanswered.length, wrong: wrong.length, correct: correct.length },
  };
}
