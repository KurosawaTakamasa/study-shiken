/*
  ================================================================
  回（セット）の組み方：模擬試験 第1〜3回・分野別の練習 第1回〜（AWS 認定 CLF・SAA で共通）
  ================================================================
  AWS AI と同じく、問題は「決まった回」で出します（packages/aif-core/src/sets.ts の説明）。決まった回にすると、
    - 同じ回を解き直したときに、前回と比べられる
    - 「次は第◯回」と案内できる
    - ゲストが解ける範囲を「第1回だけ」のように決められる（guest-access.ts）

  ■ 組み方
    模擬試験 … 65問を分野の配点どおりに。同じ問題は、ほかの模擬試験の回に入れない。
                回の数は試験の設定の上限（mock.maxSets ＝ 3）まで（開発者の決定 Q7）。
                AWS AI は「足りる限り模擬試験を足す」組み方なので、300問だと4回めができてしまう（13-aws-clf-saa.md 5-2 の注意）。
    分野別の練習 … 1つの分野の全部の問題から10問ずつ。同じ分野のほかの練習の回には入れない。回の数に上限はない。
                （模擬試験と練習は別々に組むので、練習で解いた問題が模擬試験にも出ることがある。AWS AI と同じ）
    どちらも、難易度の割合をそろえ（exam-plan.ts）、よく似た問題は同じ回に入れない。

  ■ 決まった種（たね）から作る乱数
    Math.random ではなく、決まった数（種）から作る乱数（seededRng）を使います。
    同じ種なら毎回同じ並びになるので、組み直しても同じ回ができ、テストでも確かめられるためです。

  ■ すでにある回は変えない（existing）
    組んだ回は sets.json に保存して Git に入れます（build-files.ts）。あとで問題が増えたときに全部を組み直すと、
    「第1回」の中身が変わり、前に解いた人の記録と合わなくなります。そこで、すでにある回はそのまま残し、
    まだその種類の回に入っていない問題だけで、新しい回を足します。

  画面にも DB にも触れない純粋な関数なので、sets.test.ts で単体テストしています。
*/

import type { DomainId, ExamId, ExamSpec, SetMode } from "./exam-spec";
import { domainCounts, pickQuestions, type PlanQuestion } from "./exam-plan";

export type { SetMode } from "./exam-spec";

/** 1回分の問題の組 */
export type CertSet = {
  id: string; //                 回の ID（clf-mock-01、saa-p3-02 の形）
  exam: ExamId; //               どの試験の回か（Lambda が、届いた試験と回が合っているかを確かめるのに使う）
  mode: SetMode;
  domain: DomainId | null; //    分野別の練習の分野。模擬試験は null
  number: number; //             第◯回（種類ごと・分野ごとに 1 から）
  title: string; //              画面に出す名前
  minutes: number | null; //     制限時間（分）。練習は時間なしなので null
  questionIds: string[]; //      出す問題の ID（出す順）
};

/** 回を組むときの種（この数を変えると、新しく組む回の中身が変わる） */
export const SET_SEED = 20261201;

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
 * @param spec 試験の設定（ID の頭に使う）
 * @param mode 回の種類
 * @param domain 分野（練習だけ）
 * @param number 第◯回
 * @returns clf-mock-01 や clf-p3-02 の形の ID
 */
export function setId(spec: ExamSpec, mode: SetMode, domain: DomainId | null, number: number): string {
  return mode === "mock" ? `${spec.idPrefix}-mock-${two(number)}` : `${spec.idPrefix}-p${domain}-${two(number)}`;
}

/**
 * 回の名前を作る（画面に出す）。
 *
 * @param mode 回の種類
 * @param domain 分野（練習だけ）
 * @param number 第◯回
 * @returns 「模擬試験 第1回」「分野3の練習 第2回」の形
 */
export function setTitle(mode: SetMode, domain: DomainId | null, number: number): string {
  return mode === "mock" ? `模擬試験 第${number}回` : `分野${domain}の練習 第${number}回`;
}

/**
 * 問題から、模擬試験と分野別の練習の回を組む。すでにある回（existing）は変えずに残し、足りる限り新しい回を足す
 * （模擬試験は設定の上限まで）。
 *
 * @param spec 試験の設定
 * @param pool 出してよい問題（ID・分野・難易度）。ID の順に並べて渡すと、毎回同じ結果になる
 * @param overlaps よく似た問題の対応表（exam-plan.ts の overlapMap）
 * @param existing すでにある回（sets.json の中身。初めて組むときは空）
 * @param seed 乱数の種
 * @returns 回の一覧（模擬試験の番号の順 → 練習の分野・番号の順）
 */
export function buildSets(
  spec: ExamSpec,
  pool: readonly PlanQuestion[],
  overlaps: ReadonlyMap<string, ReadonlySet<string>> = new Map(),
  existing: readonly CertSet[] = [],
  seed: number = SET_SEED,
): CertSet[] {
  const rng = seededRng(seed);

  /*
    1つの種類（模擬試験、または1つの分野の練習）の回を足していく。
    used … その種類の、すでにある回に入っている問題（新しい回には入れない）
    limit … 回の数の上限（模擬試験は spec.mock.maxSets、練習は上限なし）
  */
  const extend = (
    kept: CertSet[],
    candidates: readonly PlanQuestion[],
    counts: Partial<Record<DomainId, number>>,
    limit: number,
    make: (number: number, ids: string[]) => CertSet,
  ): CertSet[] => {
    const used = new Set(kept.flatMap((s) => s.questionIds));
    let remaining = candidates.filter((q) => !used.has(q.id));
    const out = [...kept];
    while (out.length < limit) {
      const ids = pickQuestions(spec, remaining, counts, rng, overlaps);
      if (!ids) break; // どれかの分野が足りなくなったら終わり
      out.push(make(out.length + 1, ids));
      const picked = new Set(ids);
      remaining = remaining.filter((q) => !picked.has(q.id));
    }
    return out;
  };

  const byNumber = (a: CertSet, b: CertSet) => a.number - b.number;
  const mocks = extend(
    existing.filter((s) => s.mode === "mock").sort(byNumber),
    pool,
    domainCounts(spec, spec.mock.total),
    spec.mock.maxSets,
    (number, ids) => ({
      id: setId(spec, "mock", null, number),
      exam: spec.id,
      mode: "mock",
      domain: null,
      number,
      title: setTitle("mock", null, number),
      minutes: spec.mock.minutes,
      questionIds: ids,
    }),
  );
  const practices = spec.domains.flatMap((d) =>
    extend(
      existing.filter((s) => s.mode === "practice" && s.domain === d.id).sort(byNumber),
      pool.filter((q) => q.domain === d.id),
      { [d.id]: spec.practice.total },
      Number.POSITIVE_INFINITY,
      (number, ids) => ({
        id: setId(spec, "practice", d.id, number),
        exam: spec.id,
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
 * 出してよくない問題（下書き・出題から外した問題・ほかの試験の問題）が入っていたら、ここで見つける（CLAUDE.md のルール6）。
 *
 * @param spec 試験の設定
 * @param sets 回の一覧
 * @param usable 出してよい問題の ID → 分野
 * @returns 見つかった問題点の文の並び（なければ空）
 */
export function validateSets(spec: ExamSpec, sets: readonly CertSet[], usable: ReadonlyMap<string, DomainId>): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const mockUsed = new Map<string, string>(); // 問題の ID → 入っている模擬試験の回
  for (const s of sets) {
    if (ids.has(s.id)) errors.push(`${s.id}：回の ID が重なっています`);
    ids.add(s.id);
    if (s.exam !== spec.id) errors.push(`${s.id}：試験が ${s.exam} です（${spec.id} のはず）`);
    if (s.id !== setId(spec, s.mode, s.domain, s.number)) errors.push(`${s.id}：ID と種類・番号が合いません`);
    if (s.mode === "practice" && !spec.domains.some((d) => d.id === s.domain)) errors.push(`${s.id}：分野 ${s.domain} はありません`);
    const need = s.mode === "mock" ? spec.mock.total : spec.practice.total;
    if (s.questionIds.length !== need) errors.push(`${s.id}：問題が ${s.questionIds.length} 問です（${need} 問のはず）`);
    const minutes = s.mode === "mock" ? spec.mock.minutes : null;
    if (s.minutes !== minutes) errors.push(`${s.id}：時間が ${s.minutes} 分です（${minutes} のはず）`);
    if (new Set(s.questionIds).size !== s.questionIds.length) errors.push(`${s.id}：同じ問題が2回入っています`);
    for (const q of s.questionIds) {
      const domain = usable.get(q);
      if (domain === undefined) errors.push(`${s.id}：${q} は出してよい問題ではありません`);
      else if (s.mode === "practice" && domain !== s.domain) errors.push(`${s.id}：${q} は分野${domain}の問題です`);
      if (s.mode === "mock") {
        const other = mockUsed.get(q);
        if (other && other !== s.id) errors.push(`${s.id}：${q} は ${other} にも入っています`);
        mockUsed.set(q, s.id);
      }
    }
  }
  const mockCount = sets.filter((s) => s.mode === "mock").length;
  if (mockCount > spec.mock.maxSets) errors.push(`模擬試験が ${mockCount} 回あります（上限は ${spec.mock.maxSets} 回）`);
  return errors;
}
