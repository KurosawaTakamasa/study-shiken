/*
  nextSet（次の回を決める）のテスト。
  結果画面の「次の回を解く」が、同じモードの次の番号を指し、ない回を指さないことを確かめます。
*/
import { describe, expect, it } from "vitest";

import { firstUntakenSet, nextSet, type SetRef } from "./next-set";

const SETS: SetRef[] = [
  { id: "mock-01", mode: "mock", number: 1, title: "模擬試験 第1回" },
  { id: "mock-02", mode: "mock", number: 2, title: "模擬試験 第2回" },
  { id: "mock-04", mode: "mock", number: 4, title: "模擬試験 第4回" }, // 第3回が抜けている場合
  { id: "practice-01", mode: "practice", number: 1, title: "練習 第1回" },
  { id: "practice-02", mode: "practice", number: 2, title: "練習 第2回" },
];

describe("nextSet", () => {
  it("同じモードの、番号が1つ大きい回を返す", () => {
    expect(nextSet("mock-01", SETS)?.id).toBe("mock-02");
    expect(nextSet("practice-01", SETS)?.id).toBe("practice-02");
  });

  it("番号が飛んでいても、存在する次の回を返す（ID の数字を足して作らない）", () => {
    expect(nextSet("mock-02", SETS)?.id).toBe("mock-04");
  });

  it("最後の回では null（練習の最後から模擬試験へは進まない）", () => {
    expect(nextSet("mock-04", SETS)).toBeNull();
    expect(nextSet("practice-02", SETS)).toBeNull();
  });

  it("一覧にない ID では null", () => {
    expect(nextSet("mock-99", SETS)).toBeNull();
  });

  it("一覧の並びがばらばらでも、いちばん近い次の回を返す", () => {
    expect(nextSet("mock-01", [...SETS].reverse())?.id).toBe("mock-02");
  });
});

describe("firstUntakenSet", () => {
  const IDS = ["mock-01", "mock-02", "mock-03", "mock-04"];

  it("まだ1回も解いていなければ、第1回", () => {
    expect(firstUntakenSet(IDS, [])).toBe("mock-01");
  });

  it("抜けている回があれば、最後に解いた回の次ではなく、抜けている最初の回", () => {
    expect(firstUntakenSet(IDS, ["mock-01", "mock-02", "mock-04"])).toBe(
      "mock-03",
    );
  });

  it("ほかのモードの結果が混じっていても、一覧の中だけで選ぶ", () => {
    expect(firstUntakenSet(IDS, ["practice-01", "mock-01"])).toBe("mock-02");
  });

  it("すべて解いていれば null", () => {
    expect(firstUntakenSet(IDS, IDS)).toBeNull();
  });
});
