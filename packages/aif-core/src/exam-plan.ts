/*
  ================================================================
  出題の決まり：模擬試験と分野別の練習の、問題の選び方
  ================================================================
  模擬試験 … 本番と同じ65問・90分。分野の数は、配点（20/24/28/14/14%）どおりに割り振る。
  分野別の練習 … 1つの分野から10問。時間の制限なし。

  本番の65問のうち15問は採点されない（どれかは分からない）が、このアプリでは65問すべてを採点する
  （どれが採点外かを決める根拠がないため）。

  2026-11-29（MX-7 後半）から、問題は「決まった回」で出します（開発者の決定）。
  下の pickQuestions は、回を組むとき（sets.ts の buildSets）に、決まった種から作る乱数で使います。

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
 * @param overlaps よく似た問題の対応表（overlapMap で作る。なくてもよい）
 * @returns 選んだ問題の ID の並び。足りなければ null
 */
export function pickQuestions(
  pool: readonly { id: string; domain: DomainId }[],
  counts: Partial<Record<DomainId, number>>,
  rng: () => number,
  overlaps: ReadonlyMap<string, ReadonlySet<string>> = new Map(),
): string[] | null {
  const picked: string[] = [];
  const pickedSet = new Set<string>();
  for (const d of DOMAINS) {
    const need = counts[d.id] ?? 0;
    if (need === 0) continue;
    const inDomain = pool.filter((q) => q.domain === d.id);
    if (inDomain.length < need) return null;
    /*
      よく似た問題（overlaps）は、同じ回に一緒に入れない（2026-11-28 開発者の決定「似た問題は両方残す」に合わせて）。
      まず、すでに選んだ問題と似ていないものだけで選び、それでも足りないときだけ、似た問題でうめる
      （問題が少ないうちに「準備中」にならないようにするため）。
    */
    const shuffled = shuffle(inDomain, rng);
    const chosen: string[] = [];
    for (const q of shuffled) {
      if (chosen.length >= need) break;
      const similar = overlaps.get(q.id);
      const clash = similar ? [...similar].some((o) => pickedSet.has(o)) : false;
      if (!clash) {
        chosen.push(q.id);
        pickedSet.add(q.id);
      }
    }
    for (const q of shuffled) {
      if (chosen.length >= need) break;
      if (!pickedSet.has(q.id)) {
        chosen.push(q.id);
        pickedSet.add(q.id);
      }
    }
    picked.push(...chosen);
  }
  return picked;
}

/**
 * 「よく似た問題」の記録（key.overlapWith）から、両方向の対応表を作る。
 * 35問の側にだけ書いてあっても、380問の側から引けるようにするため（A が B に似ているなら、B も A に似ている）。
 *
 * @param keys 問題の ID と、その overlapWith
 * @returns ID → 似た問題の ID の集まり
 */
export function overlapMap(keys: readonly { id: string; overlapWith?: readonly string[] }[]): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  const link = (a: string, b: string) => {
    if (!map.has(a)) map.set(a, new Set());
    map.get(a)!.add(b);
  };
  for (const k of keys) {
    for (const o of k.overlapWith ?? []) {
      link(k.id, o);
      link(o, k.id);
    }
  }
  return map;
}
