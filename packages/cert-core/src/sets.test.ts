/*
  回の組み方（exam-plan.ts・sets.ts）とゲストの範囲（guest-access.ts）の単体テスト。
  計画書（docs/spec/13-aws-clf-saa.md 5-2・5-3）の 300問の配分のテストの問題で、
  「模擬試験は3回まで」「分野の数は配点どおり」「難易度の割合がそろう」「練習は29回」を確かめます。
*/
import { describe, expect, it } from "vitest";

import { AIB, CLF, SAA, type ExamSpec } from "./exam-spec";
import { domainCounts, largestRemainder, levelCounts, overlapMap, pickQuestions, type PlanQuestion } from "./exam-plan";
import { canGuestTake } from "./guest-access";
import { nextSetFor } from "./next-set";
import { buildSets, seededRng, setId, setTitle, storedMode, validateSets, type CertSet } from "./sets";
import { makeQuestions, PLAN_300 } from "./test-fixtures";

/** テストの問題を、回の組み方に渡す形（ID・分野・難易度）にする */
function planPool(spec: ExamSpec, perDomain: Record<number, number>): PlanQuestion[] {
  return makeQuestions(spec, perDomain).bodies.map((b) => ({ id: b.id, domain: b.domain, level: b.level }));
}
const usableOf = (pool: PlanQuestion[]) => new Map(pool.map((q) => [q.id, q.domain]));
const levelOf = (pool: PlanQuestion[]) => new Map(pool.map((q) => [q.id, q.level]));

describe("割り振り", () => {
  it("最大剰余法：合計がそろう", () => {
    const m = largestRemainder(10, [
      { key: "a", share: 1 },
      { key: "b", share: 1 },
      { key: "c", share: 1 },
    ]);
    expect([...m.values()]).toEqual([4, 3, 3]);
  });

  it("模擬試験65問の分野の数は、計画書 5-2 の表のとおり", () => {
    expect(domainCounts(CLF, 65)).toEqual({ 1: 16, 2: 19, 3: 22, 4: 8 });
    expect(domainCounts(SAA, 65)).toEqual({ 1: 19, 2: 17, 3: 16, 4: 13 });
  });

  it("難易度：65問なら CLF は basic 39・advanced 26、SAA は basic 23・advanced 42", () => {
    const total = (spec: ExamSpec) => {
      const lv = Object.values(levelCounts(spec, domainCounts(spec, 65)));
      return { basic: lv.reduce((s, x) => s + x.basic, 0), advanced: lv.reduce((s, x) => s + x.advanced, 0) };
    };
    expect(total(CLF)).toEqual({ basic: 39, advanced: 26 });
    expect(total(SAA)).toEqual({ basic: 23, advanced: 42 });
    // 分野ごとの数の合計は、分野の問題数と同じ
    for (const [d, lc] of Object.entries(levelCounts(SAA, domainCounts(SAA, 65)))) {
      expect(lc.basic + lc.advanced).toBe(domainCounts(SAA, 65)[Number(d)]);
    }
  });
});

describe("問題の選び方（pickQuestions）", () => {
  it("どれかの分野が足りなければ null", () => {
    const pool = planPool(CLF, { 1: 16, 2: 19, 3: 22, 4: 7 });
    expect(pickQuestions(CLF, pool, domainCounts(CLF, 65), seededRng(1))).toBeNull();
  });

  it("ある難易度が足りなくても、分野の数が足りれば、もう一方の難易度でうめて組める", () => {
    const pool = planPool(CLF, { 1: 16, 2: 19, 3: 22, 4: 8 }).map((q) => ({ ...q, level: "advanced" as const }));
    const ids = pickQuestions(CLF, pool, domainCounts(CLF, 65), seededRng(1));
    expect(ids).toHaveLength(65);
  });

  it("よく似た問題は、ほかに選べる問題があれば同じ回に入れない", () => {
    const pool = planPool(CLF, { 1: 4 }).map((q) => ({ ...q, level: "basic" as const }));
    const overlaps = overlapMap([{ id: pool[0].id, overlapWith: [pool[1].id] }]);
    for (let seed = 1; seed <= 20; seed++) {
      const ids = pickQuestions(CLF, pool, { 1: 3 }, seededRng(seed), overlaps)!;
      expect(ids.includes(pool[0].id) && ids.includes(pool[1].id)).toBe(false);
    }
    // 全部を選ぶときは、似た問題でもうめる
    expect(pickQuestions(CLF, pool, { 1: 4 }, seededRng(1), overlaps)).toHaveLength(4);
  });
});

describe.each([
  ["CLF", CLF, { 1: 7, 2: 9, 3: 10, 4: 3 }, 39],
  ["SAA", SAA, { 1: 9, 2: 7, 3: 7, 4: 6 }, 23],
] as const)("%s：計画書の 300問で回を組む", (_name, spec, practicePerDomain, basicPerMock) => {
  const pool = planPool(spec, PLAN_300[spec.id as "clf" | "saa"]); // この表は CLF・SAA だけ（AIB は 16-aws-aib.md の計画で別）
  const sets = buildSets(spec, pool, new Map());
  const mocks = sets.filter((s) => s.mode === "mock");

  it("300問で、決まりに合わないところがない", () => {
    expect(pool).toHaveLength(300);
    expect(validateSets(spec, sets, usableOf(pool))).toEqual([]);
  });

  it("模擬試験は上限の3回まで（4回めを作れる数があっても作らない）", () => {
    expect(mocks.map((s) => s.id)).toEqual([`${spec.id}-mock-01`, `${spec.id}-mock-02`, `${spec.id}-mock-03`]);
    for (const m of mocks) {
      expect(m).toMatchObject({ exam: spec.id, minutes: spec.mock.minutes, domain: null });
      expect(m.questionIds).toHaveLength(65);
    }
    // 3回の間で同じ問題はない
    expect(new Set(mocks.flatMap((m) => m.questionIds)).size).toBe(195);
  });

  it("各回の分野の数は配点どおり、難易度は設定の割合", () => {
    const domainOf = usableOf(pool);
    const lv = levelOf(pool);
    for (const m of mocks) {
      const byDomain: Record<number, number> = {};
      for (const id of m.questionIds) byDomain[domainOf.get(id)!] = (byDomain[domainOf.get(id)!] ?? 0) + 1;
      expect(byDomain).toEqual(domainCounts(spec, 65));
      expect(m.questionIds.filter((id) => lv.get(id) === "basic")).toHaveLength(basicPerMock);
    }
  });

  it("分野別の練習は、計画書 5-2 の回の数（合計29回）で、各回10問・時間なし", () => {
    const practices = sets.filter((s) => s.mode === "practice");
    expect(practices).toHaveLength(29);
    for (const [d, n] of Object.entries(practicePerDomain)) {
      expect(practices.filter((s) => s.domain === Number(d))).toHaveLength(n);
    }
    for (const p of practices) {
      expect(p.questionIds).toHaveLength(10);
      expect(p.minutes).toBeNull();
    }
    expect(practices[0]).toMatchObject({ id: `${spec.id}-p1-01`, title: "分野1の練習 第1回" });
  });

  it("同じ種なら、何度組んでも同じ回になる", () => {
    expect(buildSets(spec, pool, new Map())).toEqual(sets);
  });
});

describe("すでにある回は変えない", () => {
  it("問題が増えても、前の回の中身はそのまま。足りる限り新しい回を足す", () => {
    // まず模擬試験1回分＋少しだけ（計画書の「第1回分から作る」順番を想定）
    // 300問のうち、各分野の先頭から 20・20・25・10問だけが先にできていた、とする（ID と分野は同じまま）
    const all = planPool(CLF, PLAN_300.clf);
    const firstN: Record<number, number> = { 1: 20, 2: 20, 3: 25, 4: 10 };
    const seen: Record<number, number> = {};
    const first = all.filter((q) => (seen[q.domain] = (seen[q.domain] ?? 0) + 1) <= firstN[q.domain]);
    const before = buildSets(CLF, first, new Map());
    expect(before.filter((s) => s.mode === "mock")).toHaveLength(1);

    const after = buildSets(CLF, all, new Map(), before);
    for (const s of before) expect(after.find((a) => a.id === s.id)).toEqual(s);
    expect(after.filter((s) => s.mode === "mock")).toHaveLength(3);
    expect(validateSets(CLF, after, usableOf(all))).toEqual([]);
  });

  it("すでに上限の回数があれば、模擬試験は足さない", () => {
    const all = planPool(CLF, PLAN_300.clf);
    const sets = buildSets(CLF, all, new Map());
    const more = planPool(CLF, { 1: 200, 2: 200, 3: 200, 4: 200 });
    expect(buildSets(CLF, more, new Map(), sets).filter((s) => s.mode === "mock")).toHaveLength(3);
  });
});

describe("問題が少ない（見本だけの）とき", () => {
  it("回は1つもできない（エラーにはならない）", () => {
    const pool = planPool(SAA, { 1: 2, 2: 1, 3: 1, 4: 1 });
    expect(buildSets(SAA, pool, new Map())).toEqual([]);
  });

  it("練習の回は、その分野に10問あればできる（模擬試験はまだ）", () => {
    const pool = planPool(SAA, { 1: 10, 2: 3 });
    const sets = buildSets(SAA, pool, new Map());
    expect(sets.map((s) => s.id)).toEqual(["saa-p1-01"]);
  });
});

describe("回の確かめ（validateSets）", () => {
  const pool = planPool(CLF, PLAN_300.clf);
  const sets = buildSets(CLF, pool, new Map());

  it("出してよくない問題・ほかの試験・上限を超えた模擬試験・模擬試験の間の重なりを見つける", () => {
    const usable = usableOf(pool);
    usable.delete(sets[0].questionIds[0]);
    expect(validateSets(CLF, sets, usable).some((e) => e.includes("出してよい問題ではありません"))).toBe(true);

    expect(validateSets(SAA, sets, usableOf(pool)).some((e) => e.includes("試験が clf です"))).toBe(true);

    const fourth: CertSet = { ...sets[0], id: "clf-mock-04", number: 4 };
    const errors = validateSets(CLF, [...sets, fourth], usableOf(pool));
    expect(errors).toContain("模擬試験が 4 回あります（上限は 3 回）");
    expect(errors.some((e) => e.includes("clf-mock-01 にも入っています"))).toBe(true);
  });

  it("問題の数・時間・ID の形の食い違いを見つける", () => {
    const bad: CertSet = { ...sets[0], minutes: 130, questionIds: sets[0].questionIds.slice(1), id: "clf-mock-1" };
    const errors = validateSets(CLF, [bad], usableOf(pool));
    expect(errors.some((e) => e.includes("64 問です"))).toBe(true);
    expect(errors.some((e) => e.includes("時間が 130 分"))).toBe(true);
    expect(errors.some((e) => e.includes("ID と種類・番号が合いません"))).toBe(true);
  });
});

describe("回の ID・名前とゲストの範囲", () => {
  it("ID は試験の頭付き", () => {
    expect(setId(SAA, "mock", null, 2)).toBe("saa-mock-02");
    expect(setId(CLF, "practice", 4, 11)).toBe("clf-p4-11");
    expect(setTitle("mock", null, 3)).toBe("模擬試験 第3回");
  });

  it("ゲストは模擬試験・練習とも第1回だけ", () => {
    expect(canGuestTake(CLF, { mode: "mock", number: 1 })).toBe(true);
    expect(canGuestTake(CLF, { mode: "mock", number: 2 })).toBe(false);
    expect(canGuestTake(SAA, { mode: "practice", number: 1 })).toBe(true);
    expect(canGuestTake(SAA, { mode: "practice", number: 2 })).toBe(false);
    expect(canGuestTake(SAA, { mode: "practice", number: 0 })).toBe(false);
  });
});

/*
  応用問題の回（2026-12-09。docs/spec/16-aws-aib.md 6章）。
  応用問題の印（applied）が付いた問題は、応用問題の回だけに入り、ふつうの回（模擬試験・分野別の練習）には入らないことを確かめます。
*/
describe("応用問題の回（applied）", () => {
  // ふつうの問題：各分野 30問。応用問題：各分野 12問（ID はふつうの問題の続きの番号）
  const normal = planPool(AIB, { 1: 30, 2: 30, 3: 30, 4: 30 });
  const applied: PlanQuestion[] = AIB.domains.flatMap((d) =>
    Array.from({ length: 12 }, (_, i) => ({
      id: `aib-${String(1000 + d.id * 100 + i).padStart(4, "0")}`,
      domain: d.id,
      level: "advanced" as const,
      applied: true,
    })),
  );
  const pool = [...normal, ...applied];
  const appliedIds = new Set(applied.map((q) => q.id));
  const sets = buildSets(AIB, pool);
  const appliedSets = sets.filter((s) => s.mode === "applied");

  it("分野ごとに、ID の順で5問ずつの回になる（12問なら2回。余りの2問は回にしない）", () => {
    expect(appliedSets.map((s) => s.id)).toEqual(["aib-a1-01", "aib-a1-02", "aib-a2-01", "aib-a2-02", "aib-a3-01", "aib-a3-02", "aib-a4-01", "aib-a4-02"]);
    expect(appliedSets[0]).toMatchObject({ mode: "applied", domain: 1, number: 1, title: "分野1の応用問題 第1回", minutes: null });
    expect(appliedSets[0].questionIds).toEqual(["aib-1100", "aib-1101", "aib-1102", "aib-1103", "aib-1104"]);
    expect(appliedSets[1].questionIds).toEqual(["aib-1105", "aib-1106", "aib-1107", "aib-1108", "aib-1109"]);
  });

  it("応用問題は、模擬試験・分野別の練習には入らない", () => {
    const inNormalSets = sets.filter((s) => s.mode !== "applied").flatMap((s) => s.questionIds);
    expect(inNormalSets.some((id) => appliedIds.has(id))).toBe(false);
    expect(validateSets(AIB, sets, usableOf(pool), appliedIds)).toEqual([]);
  });

  it("すでにある回は変えず、問題が増えたら次の回を足す", () => {
    const more: PlanQuestion[] = [1100 + 12, 1100 + 13, 1100 + 14].map((n) => ({ id: `aib-${n}`, domain: 1, level: "advanced" as const, applied: true }));
    const again = buildSets(AIB, [...pool, ...more], new Map(), sets).filter((s) => s.mode === "applied" && s.domain === 1);
    expect(again.slice(0, 2)).toEqual(appliedSets.slice(0, 2));
    // 余っていた2問（1110・1111）と、足した3問で、第3回ができる
    expect(again[2]).toMatchObject({ id: "aib-a1-03", questionIds: ["aib-1110", "aib-1111", "aib-1112", "aib-1113", "aib-1114"] });
  });

  it("設定に applied がない試験には、応用問題の回を作らない", () => {
    const clfPool = [...planPool(CLF, PLAN_300.clf), { id: "clf-9001", domain: 1, level: "advanced" as const, applied: true }];
    expect(buildSets(CLF, clfPool).some((s) => s.mode === "applied")).toBe(false);
  });

  it("応用問題の回にふつうの問題が入っていたら・ふつうの回に応用問題が入っていたら、見つける", () => {
    const wrongApplied: CertSet = { ...appliedSets[0], questionIds: [...appliedSets[0].questionIds.slice(1), "aib-0001"] };
    expect(validateSets(AIB, [wrongApplied], usableOf(pool), appliedIds)).toContain("aib-a1-01：aib-0001 は応用問題ではありません");
    const practice = sets.find((s) => s.mode === "practice" && s.domain === 1)!;
    const wrongPractice: CertSet = { ...practice, questionIds: [...practice.questionIds.slice(1), "aib-1100"] };
    expect(validateSets(AIB, [wrongPractice], usableOf(pool), appliedIds)).toContain(`${practice.id}：aib-1100 は応用問題です（ふつうの回には入れません）`);
  });

  it("ID・名前・ゲストの範囲・DB に書く値・次の回", () => {
    expect(setId(AIB, "applied", 3, 2)).toBe("aib-a3-02");
    expect(setTitle("applied", 3, 2)).toBe("分野3の応用問題 第2回");
    expect(canGuestTake(AIB, { mode: "applied", number: 1 })).toBe(true);
    expect(canGuestTake(AIB, { mode: "applied", number: 2 })).toBe(false);
    // DB の表の mode には mock・practice しか入らないので、応用問題は practice で書く
    expect(storedMode("applied")).toBe("practice");
    expect(storedMode("practice")).toBe("practice");
    expect(storedMode("mock")).toBe("mock");
    // 次の回は、応用問題の中で進む（分野別の練習の回には進まない）
    expect(nextSetFor(AIB, "aib-a1-01", sets, false)?.id).toBe("aib-a1-02");
    expect(nextSetFor(AIB, "aib-a1-02", sets, false)?.id).toBe("aib-a2-01");
    expect(nextSetFor(AIB, "aib-a1-01", sets, true)?.id).toBe("aib-a2-01");
    expect(nextSetFor(AIB, "aib-a4-02", sets, false)).toBeNull();
  });
});
