/*
  shared/set-builder.ts（セットの組み立てと構成ルールの確認）の単体テスト。

  完了条件（08-roadmap.md の M3）：
    構成ルール（16＋4、4＋1、無料の練習は無料問題だけ、重なり、難易度の平均）のテストが通る
  見本のプール（200問・135問）で組み立てて checkSets が合格すること、
  わざとルールを破ったセットを checkSets が見つけること、の両方を確かめます。
*/
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  appendMockSets,
  buildSets,
  checkSets,
  pickEvenly,
  SET_RULES,
  snakeDeal,
  toPool,
  type BuiltSet,
  type PoolQuestion,
} from "./set-builder";
import type { Category, Difficulty } from "./types/question";
import { questionBodySchema } from "./types/question-schema";
import { setsFileSchema } from "./types/set-schema";

/**
 * 見本のプールを作る。難易度は 1・2・3 を、指定した割合でくり返して付ける。
 *
 * @param alg アルゴリズムの問題数
 * @param sec セキュリティの問題数
 * @param pattern 難易度の並び（例：[1, 2, 2, 3] なら 1→2→2→3→1→… と付ける）
 */
function makePool(alg: number, sec: number, pattern: Difficulty[] = [1, 1, 1, 2, 2, 2, 2, 2, 3, 3]): PoolQuestion[] {
  const make = (prefix: string, category: Category, n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: `${prefix}-${String(i + 1).padStart(4, "0")}`,
      category,
      difficulty: pattern[i % pattern.length],
    }));
  return [...make("alg", "algorithm", alg), ...make("sec", "security", sec)];
}

/** セットをIDで探す（見つからなければテストを失敗させる） */
function find(sets: BuiltSet[], id: string): BuiltSet {
  const s = sets.find((x) => x.id === id);
  if (!s) throw new Error(`${id} がありません`);
  return s;
}

/** セットを1つだけ書き換えたコピーを作る（ルール違反を作るため） */
function replaceSet(sets: BuiltSet[], id: string, change: (s: BuiltSet) => BuiltSet): BuiltSet[] {
  return sets.map((s) => (s.id === id ? change(s) : s));
}

describe("pickEvenly・snakeDeal（組み立ての部品）", () => {
  it("pickEvenly は、やさしい問題ばかりでなく、まんべんなく選ぶ", () => {
    const sorted = makePool(10, 0, [1, 1, 1, 1, 1, 3, 3, 3, 3, 3]).sort((a, b) => a.difficulty - b.difficulty);
    const picked = pickEvenly(sorted, 4);
    expect(picked.map((q) => q.difficulty)).toEqual([1, 1, 3, 3]);
  });

  it("pickEvenly は、足りないときにエラーにする", () => {
    expect(() => pickEvenly(makePool(3, 0), 4)).toThrow();
  });

  it("snakeDeal は、折り返しながら配るので、合計の難易度がそろう", () => {
    // 難易度 1,1,2,2,3,3 を2つに配る → 1周目 A=1, B=1 / 2周目 B=2, A=2 / 3周目 A=3, B=3
    const sorted: PoolQuestion[] = [1, 1, 2, 2, 3, 3].map((d, i) => ({
      id: `q${i}`,
      category: "algorithm",
      difficulty: d as Difficulty,
    }));
    const groups = snakeDeal(sorted, 2);
    const sums = groups.map((g) => g.reduce((acc, q) => acc + q.difficulty, 0));
    expect(sums).toEqual([6, 6]);
  });
});

describe("buildSets（200問のプール：M8 のあとの形）", () => {
  const pool = makePool(160, 40);
  const sets = buildSets(pool);
  const mocks = sets.filter((s) => s.mode === "mock");
  const practices = sets.filter((s) => s.mode === "practice");

  it("構成ルールをすべて守っている", () => {
    expect(checkSets(sets, pool)).toEqual([]);
  });

  it("模擬試験は10セットで、200問をちょうど1回ずつ使う", () => {
    expect(mocks).toHaveLength(10);
    const used = mocks.flatMap((s) => s.questionIds);
    expect(new Set(used).size).toBe(200);
  });

  it("練習の第4〜30回は、問題が足りるので、練習どうしで重ならない", () => {
    const used = practices.flatMap((s) => s.questionIds);
    expect(new Set(used).size).toBe(used.length);
  });

  it("同じプールからは、何度作っても同じセットになる（固定）", () => {
    expect(buildSets(pool)).toEqual(sets);
  });
});

describe("appendMockSets（今のセットを残して、模擬試験を足す：2026-11-18 の第11回）", () => {
  /*
    200問のプールで組んだセットを「今のセット」とし、問題を20問足した220問のプールで第11回を足す。
    makePool は ID の順に難易度を付けるので、220問のプールの最初の200問は、200問のプールと同じ問題になる。
  */
  const before = buildSets(makePool(160, 40));
  const pool = makePool(176, 44);
  const sets = appendMockSets(before, pool);
  const mocks = sets.filter((s) => s.mode === "mock");

  it("構成ルールをすべて守っている", () => {
    expect(checkSets(sets, pool)).toEqual([]);
  });

  it("第1〜10回と練習30セットは、1つも変わらない", () => {
    expect(sets.filter((s) => s.id !== "mock-11")).toEqual(before);
  });

  it("第11回は、足した20問（どの模擬試験にも入っていなかった問題）だけでできていて、無料ではない", () => {
    const added = mocks.find((s) => s.id === "mock-11");
    expect(added).toBeDefined();
    expect(added!.number).toBe(11);
    expect(added!.title).toBe("模擬試験 第11回");
    expect(added!.isFree).toBe(false);
    const oldIds = new Set(before.flatMap((s) => s.questionIds));
    expect(added!.questionIds.every((id) => !oldIds.has(id))).toBe(true);
  });

  it("並びは 模擬試験（第1〜11回）→ 練習 の順", () => {
    expect(sets.map((s) => s.id).slice(0, 12)).toEqual([
      ...Array.from({ length: 11 }, (_, i) => `mock-${String(i + 1).padStart(2, "0")}`),
      "practice-01",
    ]);
  });

  it("足せる問題がなければ（もう一度実行しても）、何も変わらない", () => {
    expect(appendMockSets(sets, pool)).toEqual(sets);
    expect(appendMockSets(before, makePool(160, 40))).toEqual(before);
  });

  it("問題がもっとあれば、上限（16回）まで続けて足す", () => {
    const bigger = makePool(176 + 32, 44 + 8); // あと2回分の問題がある
    const result = appendMockSets(sets, bigger);
    expect(result.filter((s) => s.mode === "mock")).toHaveLength(13);
  });
});

describe("appendMockSets（第12〜16回を、企画どおり ID の順に足す：2026-11-21）", () => {
  /*
    第1〜11回までできている状態（上の describe と同じ作り方）を「今のセット」とし、
    100問（アルゴリズム80・セキュリティ20）を足した320問のプールで、第12〜16回を足す。
  */
  const pool220 = makePool(176, 44);
  const before = appendMockSets(buildSets(makePool(160, 40)), pool220);
  const pool = makePool(256, 64);
  const sets = appendMockSets(before, pool);
  const mocks = sets.filter((s) => s.mode === "mock");

  /** "alg-0177" のような ID を、from から n 個ならべる */
  const ids = (prefix: string, from: number, n: number) =>
    Array.from({ length: n }, (_, i) => `${prefix}-${String(from + i).padStart(4, "0")}`);

  it("構成ルールをすべて守っている", () => {
    expect(checkSets(sets, pool)).toEqual([]);
  });

  it("320問のプールでは16回まで（上限は 2026-12-13 から20回。第17回より後の分の問題はこのプールにない）", () => {
    expect(SET_RULES.mock.maxSets).toBe(20);
    expect(mocks).toHaveLength(16);
    expect(mocks.map((s) => s.number)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
  });

  it("第1〜11回と練習30セットは、1つも変わらない", () => {
    expect(sets.filter((s) => s.mode === "practice" || s.number <= 11)).toEqual(before);
  });

  it("第12〜16回は、ID の順に アルゴリズム16問 → セキュリティ4問 ずつ区切った、企画どおりの組合せ", () => {
    for (let k = 0; k < 5; k++) {
      const set = find(sets, `mock-${12 + k}`);
      expect(set.title).toBe(`模擬試験 第${12 + k}回`);
      expect(set.minutes).toBe(100);
      expect(set.isFree).toBe(false);
      expect(set.questionIds).toEqual([...ids("alg", 177 + 16 * k, 16), ...ids("sec", 45 + 4 * k, 4)]);
    }
  });

  it("上限の20回に達したら、問題が残っていても、それより多くは足さない", () => {
    const bigger = makePool(256 + 16 * 5, 64 + 4 * 5); // あと5回分の問題がある
    const result = appendMockSets(sets, bigger);
    // 足せるのは上限までの4回分（第17〜20回）だけ。足したあとにもう一度実行しても、21回目は作らない
    expect(result.filter((s) => s.mode === "mock")).toHaveLength(20);
    expect(appendMockSets(result, bigger)).toEqual(result);
  });

  it("もう一度実行しても、何も変わらない", () => {
    expect(appendMockSets(sets, pool)).toEqual(sets);
  });
});

describe("本物のセット（content/sets/sets.json）の第12〜20回", () => {
  /*
    小さな見本のプールでなく、本物の sets.json と問題本文（content/questions/body/）を読んで、
    第12〜16回が開発者の決定（06-question-pool.md 1-3）どおりか、第17回（1-4。2026-11-30）と第18〜20回（1-5。2026-12-13）が新しい問題だけでできているかを確かめます。
    読むのは本文の分野・難易度・状態だけで、正解（key）は読みません。
  */
  const root = process.cwd(); // テストはリポジトリのいちばん上で動かす（src/lib/set-summary.test.ts と同じ）
  const file = setsFileSchema.parse(JSON.parse(fs.readFileSync(path.join(root, "content/sets/sets.json"), "utf8")));
  const bodyDir = path.join(root, "content/questions/body");
  const bodies = fs
    .readdirSync(bodyDir)
    .filter((n) => n.endsWith(".json"))
    .map((n) => questionBodySchema.parse(JSON.parse(fs.readFileSync(path.join(bodyDir, n), "utf8"))));
  const pool = toPool(bodies);
  const byId = new Map(pool.map((q) => [q.id, q]));
  const ids = (prefix: string, from: number, n: number) =>
    Array.from({ length: n }, (_, i) => `${prefix}-${String(from + i).padStart(4, "0")}`);

  it("構成ルールをすべて守っている", () => {
    expect(checkSets(file.sets, pool)).toEqual([]);
  });

  it("模擬試験は20回。足すときの手順（appendMockSets）でもう一度組んでも、同じ中身", () => {
    expect(file.sets.filter((s) => s.mode === "mock")).toHaveLength(20);
    expect(appendMockSets(file.sets, pool)).toEqual(file.sets);
    // 第12〜16回を外した状態から足し直すと、今の sets.json と同じになる（企画どおりに組めることの確かめ）
    const upTo11 = file.sets.filter((s) => s.mode === "practice" || s.number <= 11);
    expect(appendMockSets(upTo11, pool)).toEqual(file.sets);
  });

  it("第12〜16回は企画どおりの問題で、どの回も 難易度1／2／3 ＝ 2／10／8（平均 2.3）、無料ではない", () => {
    for (let k = 0; k < 5; k++) {
      const set = file.sets.find((s) => s.id === `mock-${12 + k}`)!;
      expect(set.questionIds).toEqual([...ids("alg", 177 + 16 * k, 16), ...ids("sec", 45 + 4 * k, 4)]);
      expect(set.isFree).toBe(false);
      const counts = [1, 2, 3].map((d) => set.questionIds.filter((id) => byId.get(id)!.difficulty === d).length);
      expect(counts).toEqual([2, 10, 8]);
    }
  });

  it("第17回は alg-0257〜0272・sec-0065〜0068 の20問で、難易度1／2／3 ＝ 2／10／8、無料ではない", () => {
    const set = file.sets.find((s) => s.id === "mock-17")!;
    expect(set.questionIds).toEqual([...ids("alg", 257, 16), ...ids("sec", 65, 4)]);
    expect(set.isFree).toBe(false);
    const counts = [1, 2, 3].map((d) => set.questionIds.filter((id) => byId.get(id)!.difficulty === d).length);
    expect(counts).toEqual([2, 10, 8]);
  });

  it("第18〜20回は alg-0273〜0320・sec-0069〜0080 を ID の順に区切った20問ずつで、難易度1／2／3 ＝ 0／12／8、無料ではない", () => {
    for (let k = 0; k < 3; k++) {
      const set = file.sets.find((s) => s.id === `mock-${18 + k}`)!;
      expect(set.title).toBe(`模擬試験 第${18 + k}回`);
      expect(set.questionIds).toEqual([...ids("alg", 273 + 16 * k, 16), ...ids("sec", 69 + 4 * k, 4)]);
      expect(set.isFree).toBe(false);
      const counts = [1, 2, 3].map((d) => set.questionIds.filter((id) => byId.get(id)!.difficulty === d).length);
      expect(counts).toEqual([0, 12, 8]);
    }
  });
});

describe("buildSets（135問のプール：今の形）", () => {
  const pool = makePool(108, 27, [1, 1, 2, 2, 2]);
  const sets = buildSets(pool);

  it("構成ルールをすべて守っている", () => {
    expect(checkSets(sets, pool)).toEqual([]);
  });

  it("模擬試験は作れる数（6セット）だけ作る", () => {
    expect(sets.filter((s) => s.mode === "mock")).toHaveLength(6);
  });

  it("練習は30セット。第1〜3回だけ無料で、無料問題（模擬試験 第1回）だけからできている", () => {
    const practices = sets.filter((s) => s.mode === "practice");
    expect(practices).toHaveLength(30);
    const freeIds = new Set(find(sets, "mock-01").questionIds);
    for (const s of practices) {
      expect(s.isFree).toBe(s.number <= 3);
      if (s.isFree) expect(s.questionIds.every((id) => freeIds.has(id))).toBe(true);
    }
  });

  it("練習の標準の試験時間は「制限なし」（null）、模擬試験は100分", () => {
    expect(find(sets, "practice-01").minutes).toBeNull();
    expect(find(sets, "mock-01").minutes).toBe(100);
  });
});

describe("buildSets（問題が足りないとき）", () => {
  it("模擬試験を1セットも作れなければエラー", () => {
    expect(() => buildSets(makePool(15, 4))).toThrow();
  });
});

describe("checkSets（ルール違反を見つける）", () => {
  const pool = makePool(160, 40);
  const sets = buildSets(pool);

  it("16＋4 の構成でない（セキュリティが先に来ている）", () => {
    const broken = replaceSet(sets, "mock-02", (s) => ({ ...s, questionIds: [...s.questionIds].reverse() }));
    expect(checkSets(broken, pool).join("\n")).toMatch(/mock-02.*構成が違います/);
  });

  it("4＋1 の構成でない（アルゴリズムが5問）", () => {
    const algOnly = pool.filter((q) => q.category === "algorithm").slice(0, 5).map((q) => q.id);
    const broken = replaceSet(sets, "practice-10", (s) => ({ ...s, questionIds: algOnly }));
    expect(checkSets(broken, pool).join("\n")).toMatch(/practice-10.*構成が違います/);
  });

  it("無料の練習に、無料問題以外が入っている", () => {
    const paidQuestion = find(sets, "mock-05").questionIds[0];
    const broken = replaceSet(sets, "practice-02", (s) => ({
      ...s,
      questionIds: [paidQuestion, ...s.questionIds.slice(1)],
    }));
    expect(checkSets(broken, pool).join("\n")).toMatch(/practice-02.*無料問題.*以外/);
  });

  it("無料のセットの指定が違う（第2回の模擬試験も無料になっている）", () => {
    const broken = replaceSet(sets, "mock-02", (s) => ({ ...s, isFree: true }));
    expect(checkSets(broken, pool).join("\n")).toMatch(/無料の模擬試験は第1回だけ/);
  });

  it("同じ問題が2つの模擬試験に入っている", () => {
    const dup = find(sets, "mock-01").questionIds[0];
    const broken = replaceSet(sets, "mock-03", (s) => ({ ...s, questionIds: [dup, ...s.questionIds.slice(1)] }));
    expect(checkSets(broken, pool).join("\n")).toMatch(/mock-01 と mock-03 の両方/);
  });

  it("1つのセットの中で問題が重なっている", () => {
    const broken = replaceSet(sets, "practice-20", (s) => ({
      ...s,
      questionIds: [s.questionIds[0], s.questionIds[0], ...s.questionIds.slice(2)],
    }));
    expect(checkSets(broken, pool).join("\n")).toMatch(/practice-20.*2回/);
  });

  it("練習どうしの重なりが、避けられる分より多い", () => {
    // 200問なら練習は重ならないはずなので、ほかの練習と同じ問題を入れると違反になる
    const other = find(sets, "practice-05").questionIds[0];
    const broken = replaceSet(sets, "practice-25", (s) => ({ ...s, questionIds: [other, ...s.questionIds.slice(1)] }));
    expect(checkSets(broken, pool).join("\n")).toMatch(/1 回より多く使われている/);
  });

  it("2つの練習セットが、2問以上重なっている（同じ中身のセット）", () => {
    const copy = find(sets, "practice-01").questionIds;
    const broken = replaceSet(sets, "practice-04", (s) => ({ ...s, questionIds: copy }));
    expect(checkSets(broken, pool).join("\n")).toMatch(/practice-01 と practice-04 が 5 問重なっています/);
  });

  it("難易度の平均が、全体から離れすぎている", () => {
    // 練習の1セットを、難易度3だけにする
    const hardAlg = pool.filter((q) => q.category === "algorithm" && q.difficulty === 3).slice(0, 4);
    const hardSec = pool.filter((q) => q.category === "security" && q.difficulty === 3).slice(0, 1);
    const broken = replaceSet(sets, "practice-30", (s) => ({
      ...s,
      questionIds: [...hardAlg, ...hardSec].map((q) => q.id),
    }));
    expect(checkSets(broken, pool).join("\n")).toMatch(/practice-30：難易度の平均/);
  });

  it("模擬試験の数が、作れる数より少ない", () => {
    const broken = sets.filter((s) => s.id !== "mock-10");
    expect(checkSets(broken, pool).join("\n")).toMatch(/模擬試験は 10 セット作れるはず/);
  });

  it("プールにない問題が入っている", () => {
    const broken = replaceSet(sets, "mock-04", (s) => ({ ...s, questionIds: ["alg-9999", ...s.questionIds.slice(1)] }));
    expect(checkSets(broken, pool).join("\n")).toMatch(/mock-04.*プールにない問題/);
  });
});
