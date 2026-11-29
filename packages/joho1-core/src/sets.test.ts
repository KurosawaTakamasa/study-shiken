/*
  回の組み方（sets.ts）の単体テスト。
  模擬試験は本番の形（第1問は分野 (1)〜(4) から小問1つずつ・第2問A・B・第3問・第4問）で組むこと、
  すでにある回は変えないこと、見本の回（確認の済んでいない問題）の扱い、論点の練習のまとめ方を確かめる。
*/
import { describe, expect, it } from "vitest";

import { buildSets, setQuestionIds, validateSets, type SetCandidate } from "./sets";

/** 問題の候補を作る（テスト用） */
function cand(id: string, kind: "daimon" | "shomon", slot: SetCandidate["slot"], area: 1 | 2 | 3 | 4, topic = "P01", draft = false): SetCandidate {
  return { id, kind, slot, area, topics: [topic], draft };
}

/** 模擬試験1回分の問題（番号の頭を変えて何回分でも作れる） */
function oneMock(prefix: number, draft = false): SetCandidate[] {
  const id = (n: number) => `j1-${prefix}${String(n).padStart(3, "0")}`;
  return [
    cand(id(1), "shomon", "1", 1, "S01", draft),
    cand(id(2), "shomon", "1", 2, "D01", draft),
    cand(id(3), "shomon", "1", 3, "C01", draft),
    cand(id(4), "shomon", "1", 4, "A07", draft),
    cand(id(5), "daimon", "2A", 4, "N01", draft),
    cand(id(6), "daimon", "2B", 3, "M01", draft),
    cand(id(7), "daimon", "3", 3, "P01", draft),
    cand(id(8), "daimon", "4", 4, "A01", draft),
  ];
}

describe("buildSets", () => {
  it("模擬試験：本番と同じ区切り・60分で、問題がそろう回数だけ組む", () => {
    const sets = buildSets([...oneMock(1), ...oneMock(2), cand("j1-3001", "daimon", "3", 3)], []);
    const mocks = sets.filter((s) => s.mode === "mock");
    expect(mocks.map((s) => s.id)).toEqual(["j1-mock-01", "j1-mock-02"]);
    expect(mocks[0].minutes).toBe(60);
    expect(mocks[0].sections.map((s) => s.title)).toEqual(["第1問", "第2問A", "第2問B", "第3問", "第4問"]);
    expect(mocks[0].sections[0].questionIds).toHaveLength(4);
    // 同じ問題は、ほかの模擬試験に入らない
    const all = mocks.flatMap(setQuestionIds);
    expect(new Set(all).size).toBe(all.length);
    expect(mocks.some((s) => s.draft)).toBe(false);
  });

  it("論点の練習：小問を主な論点ごとに、時間なしの回にまとめる（模擬試験の小問も入る）", () => {
    const sets = buildSets(oneMock(1), []);
    const topics = sets.filter((s) => s.mode === "topic");
    expect(topics.map((s) => s.id)).toEqual(expect.arrayContaining(["j1-t-S01-01", "j1-t-A07-01"]));
    expect(topics.every((s) => s.minutes === null)).toBe(true);
    expect(topics.flatMap(setQuestionIds)).toHaveLength(4); // 大問は入らない
  });

  it("すでにある回は変えず、新しい問題だけで回を足す", () => {
    const first = buildSets(oneMock(1), []);
    const again = buildSets([...oneMock(1), ...oneMock(2)], first);
    expect(again.find((s) => s.id === "j1-mock-01")).toEqual(first.find((s) => s.id === "j1-mock-01"));
    expect(setQuestionIds(again.find((s) => s.id === "j1-mock-02")!).every((id) => id.startsWith("j1-2"))).toBe(true);
    expect(again.find((s) => s.id === "j1-t-S01-02")).toBeDefined();
  });

  it("見本の回：確認の済んでいない問題で、足りない区切りがあってもある分だけで1回組み、印を付ける", () => {
    const sample = [cand("j1-0001", "daimon", "3", 3, "P01", true), cand("j1-0002", "shomon", "1", 1, "S01", true)];
    const sets = buildSets(sample, []);
    const mock = sets.find((s) => s.mode === "mock")!;
    expect(mock.draft).toBe(true);
    expect(mock.title).toBe("【見本】模擬試験 第1回");
    expect(mock.sections.map((s) => s.slot)).toEqual(["1", "3"]);
    // 見本の回は、次に組むときに捨てて組み直す
    const again = buildSets([cand("j1-0002", "shomon", "1", 1, "S01", true)], sets);
    expect(again.find((s) => s.mode === "mock")!.sections.map((s) => s.slot)).toEqual(["1"]);
  });

  it("確認済みの問題だけなら、足りない模擬試験は組まない", () => {
    const sets = buildSets([cand("j1-0001", "daimon", "3", 3)], []);
    expect(sets.filter((s) => s.mode === "mock")).toHaveLength(0);
  });
});

describe("validateSets", () => {
  it("すでにある回に、今は出せない問題が入っていたらエラー（見本の回は見ない）", () => {
    const sets = buildSets(oneMock(1), []);
    const errors = validateSets(sets, new Set(setQuestionIds(sets[0]).slice(1)));
    expect(errors.some((e) => e.startsWith("j1-mock-01：j1-1001"))).toBe(true);
  });
});

describe("questionLabels", () => {
  it("第1問は「第1問 問1」、大問1つの区切りは区切りの名前、論点の練習は「問◯」", async () => {
    const { questionLabels } = await import("./sets");
    const labels = questionLabels([
      { slot: "1", title: "第1問", questionIds: ["a", "b"] },
      { slot: "3", title: "第3問", questionIds: ["c"] },
      { slot: "topic", title: "論点の練習", questionIds: ["d"] },
    ]);
    expect([...labels.values()]).toEqual(["第1問 問1", "第1問 問2", "第3問", "問1"]);
  });
});
