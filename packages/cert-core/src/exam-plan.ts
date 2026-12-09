/*
  ================================================================
  出題の決まり：模擬試験と分野別の練習の、問題の選び方（AWS 認定 CLF・SAA で共通）
  ================================================================
  模擬試験 … 本番と同じ65問。分野の数は、試験の設定の配点どおりに割り振る
               （CLF 24/30/34/12% → 16・19・22・8問、SAA 30/26/24/20% → 19・17・16・13問。13-aws-clf-saa.md 5-2）。
  分野別の練習 … 1つの分野から10問。時間の制限なし。

  ■ 難易度をそろえる（5-3）
    回によって難しさが大きく違わないように、各回の basic と advanced の数を、試験の設定の割合
    （CLF 60:40・SAA 35:65）に近づけて選びます。65問なら CLF は basic 39・advanced 26、SAA は basic 23・advanced 42。
    ある難易度の問題が足りないときは、もう一方の難易度でうめます（問題が少ないうちに「回が作れない」にならないように。
    分野の数は本番の配点なので必ず守り、難易度の割合は「できるだけ」守る、という順番です）。

  乱数（でたらめな数）を使う関数は、乱数を作る関数 rng を引数で受け取ります。
  テストでは決まった数を返す rng を渡せば、毎回同じ結果になって確かめやすいためです。
  考え方は AWS AI（packages/aif-core/src/exam-plan.ts）と同じで、分野の一覧を試験の設定から受け取り、難易度を足しました。
*/

import type { DomainId, ExamSpec, Level } from "./exam-spec";

/** 回を組むときに使う、問題の項目（ID・分野・難易度だけ） */
export type PlanQuestion = {
  id: string;
  domain: DomainId;
  level: Level;
  /** 応用問題なら true（body の applied）。応用問題は、応用問題の回だけに入れる（sets.ts） */
  applied?: boolean;
};

/**
 * 「最大剰余法」で、合計 total を割合どおりに整数で分ける
 * （割り算の余りが大きいものから1つずつ足して、合計をそろえる方法。同じ余りなら並びの前のものから）。
 *
 * @param total 分ける数
 * @param parts 分ける先（key と割合〈どんな数でもよい。合計に対する比で分ける〉）
 * @returns key → 分けた数（合計は total）
 */
export function largestRemainder<K extends string | number>(total: number, parts: readonly { key: K; share: number }[]): Map<K, number> {
  const sum = parts.reduce((s, p) => s + p.share, 0);
  const rows = parts.map((p, i) => {
    const exact = sum === 0 ? 0 : (total * p.share) / sum;
    return { key: p.key, i, n: Math.floor(exact), rest: exact - Math.floor(exact) };
  });
  let left = total - rows.reduce((s, r) => s + r.n, 0);
  for (const r of [...rows].sort((a, b) => b.rest - a.rest || a.i - b.i)) {
    if (left <= 0) break;
    r.n += 1;
    left -= 1;
  }
  return new Map(rows.map((r) => [r.key, r.n]));
}

/**
 * 問題数を、分野の配点どおりに割り振る。
 *
 * @param spec 試験の設定
 * @param total 全部の問題数（模擬試験は spec.mock.total）
 * @returns 分野の番号 → 問題数（番号の順）
 */
export function domainCounts(spec: ExamSpec, total: number): Record<DomainId, number> {
  const m = largestRemainder(
    total,
    spec.domains.map((d) => ({ key: d.id, share: d.weight })),
  );
  return Object.fromEntries(spec.domains.map((d) => [d.id, m.get(d.id) ?? 0]));
}

/** 分野1つ分の、難易度ごとの数 */
export type LevelCount = Record<Level, number>;

/**
 * 分野ごとの問題数を、さらに難易度（basic・advanced）に分ける。
 * 回全体の basic の数が「問題数 × basic の割合」（四捨五入）になるように、分野の間で最大剰余法で配る。
 *
 * @param spec 試験の設定（levelMix を使う）
 * @param counts 分野の番号 → 問題数
 * @returns 分野の番号 → { basic, advanced }
 */
export function levelCounts(spec: ExamSpec, counts: Partial<Record<DomainId, number>>): Record<DomainId, LevelCount> {
  const entries = Object.entries(counts)
    .map(([d, n]) => ({ domain: Number(d), n: n ?? 0 }))
    .filter((e) => e.n > 0)
    .sort((a, b) => a.domain - b.domain);
  const total = entries.reduce((s, e) => s + e.n, 0);
  const basicTotal = Math.round((total * spec.levelMix.basic) / 100);
  // 各分野の basic の数を、分野の問題数に比例させて配る（合計は basicTotal）
  const basic = largestRemainder(
    basicTotal,
    entries.map((e) => ({ key: e.domain, share: e.n })),
  );
  return Object.fromEntries(
    entries.map((e) => {
      const b = Math.min(e.n, basic.get(e.domain) ?? 0);
      return [e.domain, { basic: b, advanced: e.n - b }];
    }),
  );
}

/**
 * 並びをでたらめに並べ替えた新しい配列を返す（フィッシャー–イェーツのシャッフル。元の配列は変えない）。
 * 後ろから1つずつ、「まだ決まっていない部分のどれか」と入れかえていく方法で、どの並びも同じ確率で出ます。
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
 * 分野ごとの数に合わせて、問題をでたらめに選ぶ。どれかの分野の問題が足りないときは null（回を作らない）。
 * 選んだ問題は分野の番号の順に並べる（見直しのしやすさを優先する。AWS AI と同じ）。
 *
 * @param spec 試験の設定（分野の一覧と難易度の割合）
 * @param pool 出してよい問題（ID・分野・難易度）
 * @param counts 分野の番号 → 選ぶ数（数のない分野は選ばない）
 * @param rng 乱数を作る関数
 * @param overlaps よく似た問題の対応表（overlapMap で作る。なくてもよい）
 * @returns 選んだ問題の ID の並び。足りなければ null
 */
export function pickQuestions(
  spec: ExamSpec,
  pool: readonly PlanQuestion[],
  counts: Partial<Record<DomainId, number>>,
  rng: () => number,
  overlaps: ReadonlyMap<string, ReadonlySet<string>> = new Map(),
): string[] | null {
  const levels = levelCounts(spec, counts);
  const picked: string[] = [];
  const pickedSet = new Set<string>();

  /** すでに選んだ問題と似ているか */
  const clashes = (id: string) => {
    const similar = overlaps.get(id);
    return similar ? [...similar].some((o) => pickedSet.has(o)) : false;
  };
  /**
   * 候補から n 問を選んで pickedSet に足す。
   * よく似た問題（overlaps）は、同じ回に一緒に入れない（AWS AI と同じ）。まず似ていないものだけで選び、
   * それでも足りないときだけ、似た問題でうめる（問題が少ないうちに回が作れなくならないようにするため）。
   */
  const take = (candidates: readonly PlanQuestion[], n: number): number => {
    let got = 0;
    for (const strict of [true, false]) {
      for (const q of candidates) {
        if (got >= n) return got;
        if (pickedSet.has(q.id) || (strict && clashes(q.id))) continue;
        pickedSet.add(q.id);
        got += 1;
      }
    }
    return got;
  };

  for (const d of spec.domains) {
    const need = counts[d.id] ?? 0;
    if (need === 0) continue;
    const inDomain = pool.filter((q) => q.domain === d.id);
    if (inDomain.length < need) return null;
    const shuffled = shuffle(inDomain, rng);
    const want = levels[d.id] ?? { basic: need, advanced: 0 };
    const before = pickedSet.size;
    // 1. 難易度ごとの数どおりに選ぶ  2. 足りない分は、難易度を問わずにうめる（上の説明「できるだけ」）
    take(
      shuffled.filter((q) => q.level === "basic"),
      want.basic,
    );
    take(
      shuffled.filter((q) => q.level === "advanced"),
      want.advanced,
    );
    take(shuffled, need - (pickedSet.size - before));
    // 分野の中の並びは、シャッフルした順（basic がかたまって先に来ないように）
    picked.push(...shuffled.filter((q) => pickedSet.has(q.id)).map((q) => q.id));
  }
  return picked;
}

/**
 * 「よく似た問題」の記録（key.overlapWith）から、両方向の対応表を作る。
 * 片方の問題にだけ書いてあっても、もう片方から引けるようにするため（A が B に似ているなら、B も A に似ている）。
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
