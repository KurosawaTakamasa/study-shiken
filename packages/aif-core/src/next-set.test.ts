/*
  次に解く回を決める関数（next-set.ts）の単体テスト。
  ログイン中は「同じ種類の次の番号」、ゲストは「ゲストが解ける回の中の次」になることを確かめます。
*/
import { describe, expect, it } from "vitest";

import { nextSetFor, type SetRef } from "./next-set";

/** テスト用の回を作る */
const set = (id: string, mode: SetRef["mode"], domain: SetRef["domain"], number: number): SetRef => ({
  id,
  mode,
  domain,
  number,
  title: id,
});

const SETS: SetRef[] = [
  set("m1", "mock", null, 1),
  set("m2", "mock", null, 2),
  set("p1-1", "practice", 1, 1),
  set("p1-2", "practice", 1, 2),
  set("p2-1", "practice", 2, 1),
  set("p2-2", "practice", 2, 2),
];

describe("nextSetFor", () => {
  it("ログイン中の模擬試験は、次の番号の回", () => {
    expect(nextSetFor("m1", SETS, false)?.id).toBe("m2");
  });
  it("最後の模擬試験のあとは null", () => {
    expect(nextSetFor("m2", SETS, false)).toBeNull();
  });
  it("ゲストは第2回を解けないので、模擬試験の第1回のあとは null", () => {
    expect(nextSetFor("m1", SETS, true)).toBeNull();
  });
  it("ログイン中の練習は、同じ分野の次の回、分野の最後なら次の分野の第1回", () => {
    expect(nextSetFor("p1-1", SETS, false)?.id).toBe("p1-2");
    expect(nextSetFor("p1-2", SETS, false)?.id).toBe("p2-1");
  });
  it("ゲストの練習は、次の分野の第1回", () => {
    expect(nextSetFor("p1-1", SETS, true)?.id).toBe("p2-1");
    expect(nextSetFor("p2-1", SETS, true)).toBeNull();
  });
  it("知らない ID は null", () => {
    expect(nextSetFor("x", SETS, false)).toBeNull();
  });
});
