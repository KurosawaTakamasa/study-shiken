/*
  回の組み方（sets.ts）・ゲストの範囲（guest-access.ts）・解答のまとまりの確認（grading.ts の parseAnswerMap・chosenText）の単体テスト。
*/
import { describe, expect, it } from "vitest";

import { domainCounts, MOCK_TOTAL, overlapMap } from "./exam-plan";
import { chosenText, parseAnswerMap } from "./grading";
import { canGuestTake } from "./guest-access";
import { buildSets, seededRng, setId, validateSets } from "./sets";
import type { DomainId } from "./types";

/**
 * テスト用の問題を作る。分野ごとに n 問（ID は d1-001 の形）。
 *
 * @param perDomain 分野の番号 → 問題数
 */
function makePool(perDomain: Record<DomainId, number>) {
  return (Object.entries(perDomain) as [string, number][]).flatMap(([d, n]) =>
    Array.from({ length: n }, (_, i) => ({ id: `d${d}-${String(i + 1).padStart(3, "0")}`, domain: Number(d) as DomainId })),
  );
}

const usableOf = (pool: { id: string; domain: DomainId }[]) => new Map(pool.map((q) => [q.id, q.domain]));

describe("決まった種から作る乱数（seededRng）", () => {
  it("同じ種なら同じ並び、違う種なら違う並び", () => {
    const a = seededRng(1);
    const b = seededRng(1);
    const c = seededRng(2);
    const seqA = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(seqA);
    expect([c(), c(), c()]).not.toEqual(seqA);
    for (const v of seqA) expect(v >= 0 && v < 1).toBe(true);
  });
});

describe("回の組み方（buildSets）", () => {
  // 模擬試験2回分（13・16・18・9・9 の2倍）と少し
  const pool = makePool({ 1: 27, 2: 33, 3: 40, 4: 19, 5: 21 });

  it("模擬試験は配点どおりの65問で、回どうしで問題が重ならない", () => {
    const sets = buildSets(pool, new Map());
    const mocks = sets.filter((s) => s.mode === "mock");
    expect(mocks.map((s) => s.id)).toEqual(["aif-mock-01", "aif-mock-02"]);
    for (const m of mocks) {
      expect(m.questionIds).toHaveLength(MOCK_TOTAL);
      expect(m.minutes).toBe(90);
      const byDomain = (d: number) => m.questionIds.filter((id) => id.startsWith(`d${d}-`)).length;
      const want = domainCounts(MOCK_TOTAL);
      for (const d of [1, 2, 3, 4, 5] as const) expect(byDomain(d)).toBe(want[d]);
    }
    const all = mocks.flatMap((m) => m.questionIds);
    expect(new Set(all).size).toBe(all.length);
  });

  it("練習は分野ごとに10問ずつ、その分野の問題だけで、できるだけ多く組む", () => {
    const sets = buildSets(pool, new Map());
    const p3 = sets.filter((s) => s.mode === "practice" && s.domain === 3);
    expect(p3).toHaveLength(4); // 40問 → 4回
    expect(p3[0]).toMatchObject({ id: "aif-p3-01", title: "分野3の練習 第1回", minutes: null, number: 1 });
    for (const s of p3) expect(s.questionIds.every((id) => id.startsWith("d3-"))).toBe(true);
    expect(sets.filter((s) => s.mode === "practice" && s.domain === 4)).toHaveLength(1); // 19問 → 1回
  });

  it("同じ入力なら、何度組んでも同じ回になる", () => {
    expect(buildSets(pool, new Map())).toEqual(buildSets(pool, new Map()));
  });

  it("すでにある回は変えず、どの回にも入っていない問題だけで回を足す", () => {
    const small = makePool({ 1: 13, 2: 16, 3: 18, 4: 9, 5: 9 }); // 模擬試験1回分だけ
    const first = buildSets(small, new Map());
    expect(first.filter((s) => s.mode === "mock")).toHaveLength(1);

    const grown = [...small, ...makePool({ 1: 13, 2: 16, 3: 18, 4: 9, 5: 9 }).map((q) => ({ ...q, id: `new-${q.id}` }))];
    const second = buildSets(grown, new Map(), first);
    const mocks = second.filter((s) => s.mode === "mock");
    expect(mocks[0]).toEqual(first[0]); // 第1回はそのまま
    expect(mocks[1].questionIds.every((id) => id.startsWith("new-"))).toBe(true);
  });

  it("よく似た問題は、同じ回に一緒に入れない", () => {
    const p = makePool({ 1: 25, 2: 0, 3: 0, 4: 0, 5: 0 }); // 2回分と予備5問（予備がないと、似た問題でうめるしかなくなる）
    const overlaps = overlapMap([{ id: "d1-001", overlapWith: ["d1-002"] }]);
    for (const s of buildSets(p, overlaps).filter((x) => x.mode === "practice")) {
      expect(s.questionIds.includes("d1-001") && s.questionIds.includes("d1-002")).toBe(false);
    }
  });

  it("組んだ回は validateSets で問題なし", () => {
    expect(validateSets(buildSets(pool, new Map()), usableOf(pool))).toEqual([]);
  });
});

describe("回の確かめ（validateSets）", () => {
  const pool = makePool({ 1: 10, 2: 0, 3: 0, 4: 0, 5: 0 });
  const base = buildSets(pool, new Map());

  it("出してよくない問題・ほかの分野の問題・数の違いを見つける", () => {
    const broken = [{ ...base[0], questionIds: [...base[0].questionIds.slice(0, 9), "x-999"] }];
    expect(validateSets(broken, usableOf(pool)).join()).toContain("x-999 は出してよい問題ではありません");

    const wrongDomain = [{ ...base[0], domain: 2 as DomainId, id: setId("practice", 2, 1) }];
    expect(validateSets(wrongDomain, usableOf(pool)).join()).toContain("分野1の問題です");

    const short = [{ ...base[0], questionIds: base[0].questionIds.slice(0, 5) }];
    expect(validateSets(short, usableOf(pool)).join()).toContain("5 問です");
  });
});

describe("ゲストの範囲（canGuestTake）", () => {
  it("模擬試験は第1回だけ、練習は各分野の第1回だけ", () => {
    expect(canGuestTake({ mode: "mock", number: 1 })).toBe(true);
    expect(canGuestTake({ mode: "mock", number: 2 })).toBe(false);
    expect(canGuestTake({ mode: "practice", number: 1 })).toBe(true);
    expect(canGuestTake({ mode: "practice", number: 2 })).toBe(false);
    expect(canGuestTake({ mode: "practice", number: 0 })).toBe(false);
  });
});

describe("解答のまとまり（parseAnswerMap・chosenText）", () => {
  const qs = [
    { id: "aif-0001", choiceCount: 4 },
    { id: "aif-0002", choiceCount: 5 },
  ];

  it("出題した問題の、正しい形の解答だけを残す", () => {
    expect(parseAnswerMap({ "aif-0001": ["B"], "aif-0002": ["E", "A"], "aif-9999": ["A"] }, qs)).toEqual({
      "aif-0001": ["B"],
      "aif-0002": ["E", "A"],
    });
    expect(parseAnswerMap({ "aif-0001": ["E"] }, qs)).toEqual({}); // 4択に E はない
    expect(parseAnswerMap("abc", qs)).toEqual({});
    expect(parseAnswerMap('{"aif-0001":["C"]}', qs)).toEqual({ "aif-0001": ["C"] }); // JSON の文字列で届いたとき
    expect(parseAnswerMap(JSON.parse('{"__proto__": ["A"]}'), qs)).toEqual({});
  });

  it("記録の文字列は並び順をそろえる", () => {
    expect(chosenText(["C", "A"])).toBe("A,C");
    expect(chosenText(["B"])).toBe("B");
    expect(chosenText([])).toBeNull();
  });
});
