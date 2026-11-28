/*
  ================================================================
  マイページの集計（AWS AI プラクティショナー）
  ================================================================
  Lambda getAifMyStats が DB から読んだ本人の受験の記録（AifAttempt）を、画面に出す形にまとめます。
    - 受験の履歴（新しい順）
    - 分野別の正答率（これまでのすべての受験の合計。いちばん低い分野が「苦手な分野」）
    - 模擬試験の回ごとの最高の正答率（回の一覧に「最高◯%」と出すため）
  DB に触れない純粋な関数なので、my-stats.test.ts で単体テストしています。
*/

import { DOMAINS } from "./domains";
import type { DomainScore } from "./grading";
import type { DomainId } from "./types";

/** DB に保存した受験1回分（集計に使う項目だけ） */
export type AttemptRecord = {
  id: string;
  setId: string;
  mode: "mock" | "practice";
  correctCount: number;
  total: number;
  rate: number;
  durationSec: number;
  byDomain: { domain: DomainId; correct: number; total: number }[];
  submittedAt: string;
};

/** マイページに返すもの */
export type AifMyStats = {
  attemptCount: number;
  history: Omit<AttemptRecord, "byDomain">[]; //                   新しい順
  byDomain: DomainScore[]; //                                    分野の番号の順（解いたことのある分野だけ）
  weakestDomain: DomainId | null; //                             正答率がいちばん低い分野（同じなら番号の小さいほう）
  bestRateBySet: Record<string, number>; //                       回の ID → その回の最高の正答率
};

/**
 * 受験の記録を、マイページに出す形にまとめる。
 *
 * @param attempts 本人の受験の記録（並び順は問わない）
 * @returns マイページに出す集計
 */
export function summarizeMyStats(attempts: readonly AttemptRecord[]): AifMyStats {
  const sorted = [...attempts].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  const sum = new Map<DomainId, { correct: number; total: number }>();
  for (const a of attempts) {
    for (const d of a.byDomain ?? []) {
      const cur = sum.get(d.domain) ?? { correct: 0, total: 0 };
      sum.set(d.domain, { correct: cur.correct + d.correct, total: cur.total + d.total });
    }
  }
  const byDomain: DomainScore[] = DOMAINS.flatMap((d) => {
    const s = sum.get(d.id);
    if (!s || s.total === 0) return [];
    return [{ domain: d.id, correct: s.correct, total: s.total, rate: Math.round((s.correct / s.total) * 100) }];
  });
  const weakest = [...byDomain].sort((a, b) => a.rate - b.rate || a.domain - b.domain)[0];

  const bestRateBySet: Record<string, number> = {};
  for (const a of attempts) bestRateBySet[a.setId] = Math.max(bestRateBySet[a.setId] ?? 0, a.rate);

  return {
    attemptCount: attempts.length,
    history: sorted.map(({ byDomain: _omit, ...rest }) => rest),
    byDomain,
    weakestDomain: weakest?.domain ?? null,
    bestRateBySet,
  };
}
