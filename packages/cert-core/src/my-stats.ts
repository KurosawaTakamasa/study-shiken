/*
  ================================================================
  マイページの集計（AWS 認定 CLF・SAA で共通）
  ================================================================
  Lambda が DB から読んだ本人の記録を、画面に出す形にまとめます。AWS AI（packages/aif-core/src/my-stats.ts）と同じ形です。
    - 受験の履歴（新しい順）。各回に「このサイトの合格の目安に届いたか」を付ける
    - 分野別の正答率（これまでのすべての受験の合計。いちばん低い分野が「苦手な分野」）
    - 回ごとの最高の正答率（回の一覧に「最高◯%」と出すため）
    - 1問ずつの記録（summarizeSingleStats）

  ■ 試験で絞る
    CLF と SAA の記録は、同じ表（Cert* の仮名）に exam の項目を付けて入れます（開発者の決定 Q3：案2）。
    Lambda は exam で絞って読みますが、もし別の試験の行が混ざって届いても数えないように、ここでも exam を確かめます
    （SAA の記録が CLF のマイページに数えられると、正答率が正しくなくなるため。二重の守り）。

  DB に触れない純粋な関数なので、my-stats.test.ts で単体テストしています。
*/

import type { DomainId, ExamId, ExamSpec } from "./exam-spec";
import { isPassing, rateOf, type DomainScore } from "./grading";
import type { SetMode } from "./sets";
import { lastResults, type HistoryRow } from "./single";

/** DB に保存した受験1回分（集計に使う項目だけ） */
export type AttemptRecord = {
  id: string;
  exam: ExamId;
  setId: string;
  mode: SetMode;
  correctCount: number;
  total: number;
  rate: number;
  durationSec: number;
  byDomain: { domain: DomainId; correct: number; total: number }[];
  submittedAt: string;
};

/** 履歴の1行（分野別の内訳は除き、合格の目安に届いたかを足したもの） */
export type HistoryItem = Omit<AttemptRecord, "byDomain"> & { passed: boolean };

/** マイページに返すもの */
export type MyStats = {
  attemptCount: number;
  history: HistoryItem[]; //                 新しい順
  byDomain: DomainScore[]; //                分野の番号の順（解いたことのある分野だけ）
  weakestDomain: DomainId | null; //         正答率がいちばん低い分野（同じなら番号の小さいほう）
  bestRateBySet: Record<string, number>; //  回の ID → その回の最高の正答率
};

/**
 * 分野ごとの合計から、分野別の正答率と「いちばん苦手な分野」を出す（受験と1問ずつの両方で同じ決まりにするため、1つにまとめた）。
 *
 * @param spec 試験の設定
 * @param sum 分野の番号 → 正解の数と問題の数
 */
function domainSummary(spec: ExamSpec, sum: ReadonlyMap<DomainId, { correct: number; total: number }>) {
  const byDomain: DomainScore[] = spec.domains.flatMap((d) => {
    const s = sum.get(d.id);
    if (!s || s.total === 0) return [];
    return [{ domain: d.id, correct: s.correct, total: s.total, rate: rateOf(s.correct, s.total) }];
  });
  // 全問正解の分野は「苦手」ではないので、候補から外す（2026-12-06 の不具合の修正：
  // 全部の分野が 100% のときに、番号のいちばん小さい分野に「いちばん苦手」と出ていた）。
  // 正答率（四捨五入した %）ではなく正解の数で比べるのは、199/200 のような分野が 100% に丸められても候補に残すため
  const weakest = byDomain.filter((d) => d.correct < d.total).sort((a, b) => a.rate - b.rate || a.domain - b.domain)[0];
  return { byDomain, weakestDomain: weakest?.domain ?? null };
}

/**
 * 受験の記録を、マイページに出す形にまとめる。
 *
 * @param spec 試験の設定（この試験の記録だけを数える）
 * @param attempts 本人の受験の記録（並び順は問わない）
 * @returns マイページに出す集計
 */
export function summarizeMyStats(spec: ExamSpec, attempts: readonly AttemptRecord[]): MyStats {
  const mine = attempts.filter((a) => a.exam === spec.id);
  const sorted = [...mine].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  const sum = new Map<DomainId, { correct: number; total: number }>();
  for (const a of mine) {
    for (const d of a.byDomain ?? []) {
      const cur = sum.get(d.domain) ?? { correct: 0, total: 0 };
      sum.set(d.domain, { correct: cur.correct + d.correct, total: cur.total + d.total });
    }
  }

  const bestRateBySet: Record<string, number> = {};
  for (const a of mine) bestRateBySet[a.setId] = Math.max(bestRateBySet[a.setId] ?? 0, a.rate);

  return {
    attemptCount: mine.length,
    history: sorted.map(({ byDomain: _omit, ...rest }) => ({ ...rest, passed: isPassing(spec, rest.rate) })),
    ...domainSummary(spec, sum),
    bestRateBySet,
  };
}

// ---------------------------------------------------------------
// 1問ずつの記録
// ---------------------------------------------------------------

/** 1問ずつのモードの記録を表す mode の値（Lambda が書く値） */
export const SINGLE_MODE = "single";

/** 1問ずつで、最後に解いたときに不正解だった問題1問分 */
export type SingleWrongItem = {
  questionId: string;
  domain: DomainId;
  topic: string; //           問題の題（テーマ）
  lastAnsweredAt: string; //  最後に解いた日時（ISO 形式）
};

/** マイページの「1問ずつの記録」の欄に出すもの */
export type SingleStats = {
  answered: number; //     解いた数（のべ）
  correct: number; //      正解の数（のべ）
  rate: number | null; //  正答率。1問も解いていなければ null（0% と出すと、全部間違えたように見えるため）
  solvedCount: number; //  解いた問題の種類の数（同じ問題は1と数える）
  poolTotal: number; //    出してよい問題の総数
  byDomain: DomainScore[];
  weakestDomain: DomainId | null;
  wrong: SingleWrongItem[]; //  間違えた問題（最後に解いたのが新しい順）
};

/**
 * 解答の記録のうち、1問ずつのモードの分だけから、マイページの「1問ずつの記録」をまとめる。
 *
 * 出してよい問題（pool）にない問題の記録は、どの数にも入れません。pool はその試験の問題だけなので、
 * ほかの試験の記録もここで自然に外れます。正解・解説は使いません（CLAUDE.md のルール1）。
 *
 * @param spec 試験の設定
 * @param history 本人の解答の記録（mode が "single" の行だけを使う）
 * @param pool 出してよい問題（ID・分野・テーマ）
 * @returns 1問ずつの記録のまとめ
 */
export function summarizeSingleStats(
  spec: ExamSpec,
  history: readonly HistoryRow[],
  pool: readonly { id: string; domain: DomainId; topic: string }[],
): SingleStats {
  const byId = new Map(pool.map((q) => [q.id, q]));
  const rows = history.filter((h) => h.mode === SINGLE_MODE && byId.has(h.questionId));
  const correct = rows.filter((r) => r.correct).length;

  const sum = new Map<DomainId, { correct: number; total: number }>();
  for (const r of rows) {
    const d = byId.get(r.questionId)!.domain;
    const cur = sum.get(d) ?? { correct: 0, total: 0 };
    sum.set(d, { correct: cur.correct + (r.correct ? 1 : 0), total: cur.total + 1 });
  }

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
    rate: rows.length === 0 ? null : rateOf(correct, rows.length),
    solvedCount: last.size,
    poolTotal: pool.length,
    ...domainSummary(spec, sum),
    wrong,
  };
}
