/*
  ================================================================
  マイページの集計（AWS AI プラクティショナー）
  ================================================================
  Lambda getAifMyStats が DB から読んだ本人の受験の記録（AifAttempt）を、画面に出す形にまとめます。
    - 受験の履歴（新しい順）
    - 分野別の正答率（これまでのすべての受験の合計。いちばん低い分野が「苦手な分野」）
    - 模擬試験の回ごとの最高の正答率（回の一覧に「最高◯%」と出すため）
  DB に触れない純粋な関数なので、my-stats.test.ts で単体テストしています。

  ■ 1問ずつの記録（summarizeSingleStats。2026-11-30 開発者の依頼）
    上の集計は受験（AifAttempt）だけを数えます。1問ずつのモードで解いた記録は、解答の記録（AifAnswerHistory）に
    mode: "single" で残っているので、それだけを数えて、マイページの「1問ずつの記録」の欄を作ります
    （4つのサイトで同じ形。docs/spec/10-multi-exam.md 9-17）。
*/

import { DOMAINS } from "./domains";
import type { DomainScore } from "./grading";
import { lastResults, type HistoryRow } from "./single";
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
  // 全問正解の分野は「苦手」ではないので、候補から外す（2026-12-06 の不具合の修正：
  // 全部の分野が 100% のときに、番号のいちばん小さい分野に「いちばん苦手」と出ていた）。
  // 正答率（四捨五入した %）ではなく正解の数で比べるのは、199/200 のような分野が 100% に丸められても候補に残すため
  const weakest = byDomain.filter((d) => d.correct < d.total).sort((a, b) => a.rate - b.rate || a.domain - b.domain)[0];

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

// ---------------------------------------------------------------
// 1問ずつの記録（2026-11-30）
// ---------------------------------------------------------------

/** 1問ずつのモードの記録を表す mode の値（Lambda submitAifSingle が書く値） */
export const SINGLE_MODE = "single";

/** 1問ずつで、最後に解いたときに不正解だった問題1問分 */
export type SingleWrongItem = {
  questionId: string;
  domain: DomainId;
  topic: string; //           問題の題（テーマ）
  lastAnsweredAt: string; //  最後に解いた日時（ISO 形式）
};

/** マイページの「1問ずつの記録」の欄に出すもの */
export type AifSingleStats = {
  answered: number; //     解いた数（のべ。同じ問題を2回解けば2と数える）
  correct: number; //      正解の数（のべ）
  rate: number | null; //  正答率（0〜100 の整数）。1問も解いていなければ null（0% と出すと、全部間違えたように見えるため）
  solvedCount: number; //  解いた問題の種類の数（同じ問題は1と数える）
  poolTotal: number; //    出してよい問題の総数（1問ずつのモードで出る問題の数）
  byDomain: DomainScore[]; //            分野別の正答率（分野の番号の順。解いたことのある分野だけ）
  weakestDomain: DomainId | null; //     正答率がいちばん低い分野（受験の集計と同じ決まり。同じなら番号の小さいほう）
  wrong: SingleWrongItem[]; //           間違えた問題（最後に解いたのが新しい順）
};

/**
 * 解答の記録のうち、1問ずつのモードの分だけから、マイページの「1問ずつの記録」をまとめる。
 *
 * 出してよい問題（pool）にない問題の記録は、どの数にも入れません（問題を外したあとも、おかしな数にならないように）。
 * 正解・解説は使いません。解答の記録にある「正解したかどうか」だけで足ります（CLAUDE.md のルール1）。
 *
 * @param history 本人の解答の記録（模擬試験・練習の分が混ざっていてよい。mode が "single" の行だけを使う）
 * @param pool 出してよい問題（ID・分野・テーマ）。この数が「出してよい問題の総数」になる
 * @returns 1問ずつの記録のまとめ
 */
export function summarizeSingleStats(
  history: readonly HistoryRow[],
  pool: readonly { id: string; domain: DomainId; topic: string }[],
): AifSingleStats {
  const byId = new Map(pool.map((q) => [q.id, q]));
  const rows = history.filter((h) => h.mode === SINGLE_MODE && byId.has(h.questionId));

  const correct = rows.filter((r) => r.correct).length;

  // 分野別（受験の集計 summarizeMyStats と同じ形・同じ「いちばん苦手」の決め方）
  const sum = new Map<DomainId, { correct: number; total: number }>();
  for (const r of rows) {
    const d = byId.get(r.questionId)!.domain;
    const cur = sum.get(d) ?? { correct: 0, total: 0 };
    sum.set(d, { correct: cur.correct + (r.correct ? 1 : 0), total: cur.total + 1 });
  }
  const byDomain: DomainScore[] = DOMAINS.flatMap((d) => {
    const s = sum.get(d.id);
    if (!s) return [];
    return [{ domain: d.id, correct: s.correct, total: s.total, rate: Math.round((s.correct / s.total) * 100) }];
  });
  // 全問正解の分野は「苦手」ではないので、候補から外す（2026-12-06 の不具合の修正：
  // 全部の分野が 100% のときに、番号のいちばん小さい分野に「いちばん苦手」と出ていた）。
  // 正答率（四捨五入した %）ではなく正解の数で比べるのは、199/200 のような分野が 100% に丸められても候補に残すため
  const weakest = byDomain.filter((d) => d.correct < d.total).sort((a, b) => a.rate - b.rate || a.domain - b.domain)[0];

  // 間違えた問題：1問ずつで最後に解いたときに不正解だった問題（single.ts の lastResults。出す順番と同じ「最後」の決め方）
  const last = lastResults(rows);
  const wrong: SingleWrongItem[] = [];
  for (const [questionId, r] of last) {
    if (r.correct) continue; // あとで正解していれば、一覧から外す
    const q = byId.get(questionId)!;
    wrong.push({ questionId, domain: q.domain, topic: q.topic, lastAnsweredAt: r.answeredAt });
  }
  wrong.sort((a, b) => b.lastAnsweredAt.localeCompare(a.lastAnsweredAt) || a.questionId.localeCompare(b.questionId));

  return {
    answered: rows.length,
    correct,
    rate: rows.length === 0 ? null : Math.round((correct / rows.length) * 100),
    solvedCount: last.size,
    poolTotal: pool.length,
    byDomain,
    weakestDomain: weakest?.domain ?? null,
    wrong,
  };
}
