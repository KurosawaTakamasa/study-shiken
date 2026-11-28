/*
  ================================================================
  採点（AWS AI プラクティショナー）
  ================================================================
  ・単一選択：選んだ1つが正解なら正解。
  ・複数選択：選んだ組が正解の組と「ちょうど同じ」ときだけ正解（本番と同じく部分点なし）。
  ・得点は正答率（%）。本番の 100〜1,000 のスケールスコアは計算方法が公開されていないので、換算はしない
    （docs/spec/10-multi-exam.md 3-1）。

  採点はサーバー（サーバーアクション）で行います。この関数そのものは純粋な関数なので、単体テストで確かめます。
*/

import { DOMAINS } from "./domains";
import { LABELS, type DomainId, type Label } from "./types";

/**
 * 選んだ記号の並びが、正解の組とちょうど同じか（順番は問わない）。
 *
 * @param selected 選んだ記号
 * @param answer 正解の記号
 * @returns 正解なら true
 */
export function isCorrect(selected: readonly Label[], answer: readonly Label[]): boolean {
  const s = new Set(selected);
  if (s.size !== selected.length) return false; // 同じ記号を2回送ってきたものは不正な解答として不正解
  return s.size === answer.length && answer.every((a) => s.has(a));
}

/**
 * 画面から届いた解答を確かめる（記号以外・重なり・数の多すぎを落とす）。
 * 画面から届く値は、開発者ツールで自由に書き換えられるので、信用せずにここで形を確かめる。
 *
 * @param value 届いた値
 * @param choiceCount その問題の選択肢の数
 * @returns 正しい形の記号の並び。形が違えば空の並び（＝未解答として不正解）
 */
export function sanitizeSelection(value: unknown, choiceCount: number): Label[] {
  if (!Array.isArray(value)) return [];
  const allowed = LABELS.slice(0, choiceCount) as readonly string[];
  const picked = value.filter((v): v is Label => typeof v === "string" && allowed.includes(v));
  return new Set(picked).size === picked.length ? picked : [];
}

/** 分野1つ分の成績 */
export type DomainScore = { domain: DomainId; correct: number; total: number; rate: number };

/**
 * 正誤の一覧から、全体と分野別の正答率を出す。
 *
 * @param results 問題ごとの分野と正誤
 * @returns 正解数・問題数・正答率（0〜100 の整数）・分野別の成績（問題のある分野だけ、番号の順）
 */
export function summarize(results: readonly { domain: DomainId; correct: boolean }[]) {
  const correct = results.filter((r) => r.correct).length;
  const total = results.length;
  const byDomain: DomainScore[] = DOMAINS.flatMap((d) => {
    const inD = results.filter((r) => r.domain === d.id);
    if (inD.length === 0) return [];
    const c = inD.filter((r) => r.correct).length;
    return [{ domain: d.id, correct: c, total: inD.length, rate: Math.round((c / inD.length) * 100) }];
  });
  return { correct, total, rate: total === 0 ? 0 : Math.round((correct / total) * 100), byDomain };
}
