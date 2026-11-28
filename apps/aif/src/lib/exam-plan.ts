/*
  ================================================================
  出題の決まり：模擬試験と分野別の練習の、問題の選び方
  ================================================================
  模擬試験 … 本番と同じ65問・90分。分野の数は、配点（20/24/28/14/14%）どおりに割り振る。
  分野別の練習 … 1つの分野から10問。時間の制限なし。

  本番の65問のうち15問は採点されない（どれかは分からない）が、このアプリでは65問すべてを採点する
  （どれが採点外かを決める根拠がないため）。

  乱数（でたらめな数）を使う関数は、乱数を作る関数 rng を引数で受け取ります。
  テストでは決まった数を返す rng を渡せば、毎回同じ結果になって確かめやすいためです。
*/

import { DOMAINS } from "./domains";
import type { DomainId } from "./types";

/** 模擬試験の問題数（本番と同じ） */
export const MOCK_TOTAL = 65;
/** 模擬試験の時間（分。本番と同じ） */
export const MOCK_MINUTES = 90;
/** 分野別の練習の問題数 */
export const PRACTICE_COUNT = 10;

/**
 * 問題数を、分野の配点どおりに割り振る（最大剰余法 ＝ 割り算の余りが大きい分野から1問ずつ足して、合計をそろえる方法）。
 * 65問なら 13・16・18・9・9 になる。
 *
 * @param total 全部の問題数
 * @returns 分野の番号 → 問題数
 */
export function domainCounts(total: number): Record<DomainId, number> {
  const raw = DOMAINS.map((d) => ({ id: d.id, exact: (total * d.weight) / 100 }));
  const counts = raw.map((r) => ({ id: r.id, n: Math.floor(r.exact), rest: r.exact - Math.floor(r.exact) }));
  let left = total - counts.reduce((s, c) => s + c.n, 0);
  // 余りの大きい順（同じなら分野の番号の小さい順）に1問ずつ足す
  for (const c of [...counts].sort((a, b) => b.rest - a.rest || a.id - b.id)) {
    if (left <= 0) break;
    c.n += 1;
    left -= 1;
  }
  return Object.fromEntries(counts.map((c) => [c.id, c.n])) as Record<DomainId, number>;
}

/**
 * 並びをでたらめに並べ替えた新しい配列を返す（フィッシャー–イェーツのシャッフル。元の配列は変えない）。
 *
 * @param items 並べ替えるもの
 * @param rng 0以上1未満の数を返す関数（ふつうは Math.random）
 * @returns 並べ替えた配列
 */
export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 分野ごとの数に合わせて、問題をでたらめに選ぶ。どれかの分野の問題が足りないときは null（「準備中」と出すため）。
 * 選んだ問題は分野の番号の順に並べる（本番も分野ごとにまとまってはいないが、見直しのしやすさを優先する）。
 *
 * @param pool 出してよい問題（id と分野だけでよい）
 * @param counts 分野の番号 → 選ぶ数（数のない分野は選ばない）
 * @param rng 乱数を作る関数
 * @returns 選んだ問題の ID の並び。足りなければ null
 */
export function pickQuestions(
  pool: readonly { id: string; domain: DomainId }[],
  counts: Partial<Record<DomainId, number>>,
  rng: () => number,
): string[] | null {
  const picked: string[] = [];
  for (const d of DOMAINS) {
    const need = counts[d.id] ?? 0;
    if (need === 0) continue;
    const inDomain = pool.filter((q) => q.domain === d.id);
    if (inDomain.length < need) return null;
    picked.push(...shuffle(inDomain, rng).slice(0, need).map((q) => q.id));
  }
  return picked;
}
