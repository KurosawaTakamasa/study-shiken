/*
  ================================================================
  回（セット）の組み方：模擬試験 第1回〜・分野別の練習 第1回〜
  ================================================================
  2026-11-29（MX-7 後半）の開発者の決定で、AWS AI の問題は、基本情報と同じく「決まった回」で出します
  （それまでは、始めるたびにでたらめに65問を選んでいました）。決まった回にすると、
    - 同じ回を解き直したときに、前回と比べられる
    - 「次は第◯回」と案内できる
    - ゲスト（ログインしない人）が解ける範囲を「第1回だけ」のように決められる（guest-access.ts）
  という良さがあります。

  ■ 組み方
    模擬試験 … 65問を分野の配点どおり（13・16・18・9・9問）に。同じ問題は、ほかの模擬試験の回に入れない。
    分野別の練習 … 1つの分野から10問。同じ分野のほかの練習の回には入れない。
    （模擬試験と練習の間では、同じ問題が出ることがあります。別々に組むので、練習で解いた問題が模擬試験にも出ます）
    よく似た問題（key.overlapWith）は、同じ回に一緒に入れません（exam-plan.ts の pickQuestions）。

  ■ 決まった種（たね）から作る乱数
    回の組み方には乱数を使いますが、Math.random ではなく、決まった数（種）から作る乱数（seededRng）を使います。
    同じ種なら毎回同じ並びになるので、組み直しても同じ回ができ、テストでも確かめられるためです。

  ■ すでにある回は変えない（existing）
    組んだ回は apps/aif/content/sets/sets.json に保存して Git に入れます（scripts/build-sets.mjs）。
    あとで問題が増えたときに全部を組み直すと、「第1回」の中身が変わり、前に解いた人の記録と合わなくなります。
    そこで、すでにある回はそのまま残し、まだどの回にも入っていない問題だけで、新しい回を足します。

  画面にも DB にも触れない純粋な関数なので、sets.test.ts で単体テストしています。
*/

import { DOMAINS } from "./domains";
import { domainCounts, MOCK_MINUTES, MOCK_TOTAL, pickQuestions, PRACTICE_COUNT } from "./exam-plan";
import type { DomainId } from "./types";

/** 回の種類（模擬試験・分野別の練習） */
export type AifSetMode = "mock" | "practice";

/** 1回分の問題の組 */
export type AifSet = {
  id: string; //                 回の ID（aif-mock-01、aif-p3-02 の形）
  mode: AifSetMode;
  domain: DomainId | null; //    分野別の練習の分野。模擬試験は null
  number: number; //             第◯回（種類ごと・分野ごとに 1 から）
  title: string; //              画面に出す名前
  minutes: number | null; //     制限時間（分）。練習は時間なしなので null
  questionIds: string[]; //      出す問題の ID（出す順）
};

/** 回を組むときの種（この数を変えると、新しく組む回の中身が変わる） */
export const SET_SEED = 20261129;

/**
 * 決まった種から、0以上1未満の数を次々に返す関数を作る（mulberry32 という、短くて速い乱数の作り方）。
 * 暗号のような安全さはないが、回の組み方を決めるだけなので十分。
 *
 * @param seed 種（整数）
 * @returns 呼ぶたびに次の数を返す関数（Math.random と同じ使い方）
 */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0; // >>> 0 ＝ 0 以上の32ビットの整数にそろえる
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 2けたの番号（1 → "01"） */
const two = (n: number) => String(n).padStart(2, "0");

/**
 * 回の ID を作る。
 *
 * @param mode 回の種類
 * @param domain 分野（練習だけ）
 * @param number 第◯回
 * @returns aif-mock-01 や aif-p3-02 の形の ID
 */
export function setId(mode: AifSetMode, domain: DomainId | null, number: number): string {
  return mode === "mock" ? `aif-mock-${two(number)}` : `aif-p${domain}-${two(number)}`;
}

/**
 * 回の名前を作る（画面に出す）。
 *
 * @param mode 回の種類
 * @param domain 分野（練習だけ）
 * @param number 第◯回
 * @returns 「模擬試験 第1回」「分野3の練習 第2回」の形
 */
export function setTitle(mode: AifSetMode, domain: DomainId | null, number: number): string {
  return mode === "mock" ? `模擬試験 第${number}回` : `分野${domain}の練習 第${number}回`;
}

/**
 * 問題から、模擬試験と分野別の練習の回を組む。すでにある回（existing）は変えずに残し、足りる限り新しい回を足す。
 *
 * @param pool 出してよい問題（ID と分野）。ID の順に並べて渡すと、毎回同じ結果になる
 * @param overlaps よく似た問題の対応表（exam-plan.ts の overlapMap）
 * @param existing すでにある回（sets.json の中身。初めて組むときは空）
 * @param seed 乱数の種
 * @returns 回の一覧（模擬試験の番号の順 → 練習の分野・番号の順）
 */
export function buildSets(
  pool: readonly { id: string; domain: DomainId }[],
  overlaps: ReadonlyMap<string, ReadonlySet<string>>,
  existing: readonly AifSet[] = [],
  seed: number = SET_SEED,
): AifSet[] {
  const rng = seededRng(seed);

  /*
    1つの種類（模擬試験、または1つの分野の練習）の回を足していく。
    used … その種類の、すでにある回に入っている問題（新しい回には入れない）
  */
  const extend = (
    kept: AifSet[],
    candidates: readonly { id: string; domain: DomainId }[],
    counts: Partial<Record<DomainId, number>>,
    make: (number: number, ids: string[]) => AifSet,
  ): AifSet[] => {
    const used = new Set(kept.flatMap((s) => s.questionIds));
    let remaining = candidates.filter((q) => !used.has(q.id));
    const out = [...kept];
    for (;;) {
      const ids = pickQuestions(remaining, counts, rng, overlaps);
      if (!ids) break; // どれかの分野が足りなくなったら終わり
      out.push(make(out.length + 1, ids));
      const picked = new Set(ids);
      remaining = remaining.filter((q) => !picked.has(q.id));
    }
    return out;
  };

  const byNumber = (a: AifSet, b: AifSet) => a.number - b.number;
  const mocks = extend(
    existing.filter((s) => s.mode === "mock").sort(byNumber),
    pool,
    domainCounts(MOCK_TOTAL),
    (number, ids) => ({
      id: setId("mock", null, number),
      mode: "mock",
      domain: null,
      number,
      title: setTitle("mock", null, number),
      minutes: MOCK_MINUTES,
      questionIds: ids,
    }),
  );
  const practices = DOMAINS.flatMap((d) =>
    extend(
      existing.filter((s) => s.mode === "practice" && s.domain === d.id).sort(byNumber),
      pool.filter((q) => q.domain === d.id),
      { [d.id]: PRACTICE_COUNT },
      (number, ids) => ({
        id: setId("practice", d.id, number),
        mode: "practice",
        domain: d.id,
        number,
        title: setTitle("practice", d.id, number),
        minutes: null,
        questionIds: ids,
      }),
    ),
  );
  return [...mocks, ...practices];
}

/**
 * 回の一覧に、おかしなところがないか確かめる（sets.json を読んだとき・作ったときに使う）。
 * 出してよくない問題（下書き・出題から外した問題）が入っていたら、ここで見つける（CLAUDE.md のルール6）。
 *
 * @param sets 回の一覧
 * @param usable 出してよい問題の ID と分野
 * @returns 見つかった問題点の文の並び（なければ空）
 */
export function validateSets(sets: readonly AifSet[], usable: ReadonlyMap<string, DomainId>): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const s of sets) {
    if (ids.has(s.id)) errors.push(`${s.id}：回の ID が重なっています`);
    ids.add(s.id);
    if (s.id !== setId(s.mode, s.domain, s.number)) errors.push(`${s.id}：ID と種類・番号が合いません`);
    const need = s.mode === "mock" ? MOCK_TOTAL : PRACTICE_COUNT;
    if (s.questionIds.length !== need) errors.push(`${s.id}：問題が ${s.questionIds.length} 問です（${need} 問のはず）`);
    if (new Set(s.questionIds).size !== s.questionIds.length) errors.push(`${s.id}：同じ問題が2回入っています`);
    for (const q of s.questionIds) {
      const domain = usable.get(q);
      if (domain === undefined) errors.push(`${s.id}：${q} は出してよい問題ではありません`);
      else if (s.mode === "practice" && domain !== s.domain) errors.push(`${s.id}：${q} は分野${domain}の問題です`);
    }
  }
  return errors;
}
