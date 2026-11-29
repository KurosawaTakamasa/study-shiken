/*
  ゲストの記録（guest-records.ts）の単体テスト。
  形の違うデータを捨てること・新しい順に足して上限で切ること・回ごとの最高点を確かめる。
*/
import { describe, expect, it } from "vitest";

import { addRecord, bestOf, MAX_RECORDS, parseRecords, type GuestRecord } from "./guest-records";

const rec = (setId: string, earned: number): GuestRecord => ({
  setId,
  title: "模擬試験 第1回",
  earned,
  points: 100,
  sections: [{ title: "第1問", earned: 10, points: 20 }],
  at: "2026-11-29T10:00:00.000Z",
});

describe("parseRecords", () => {
  it("正しい形の記録だけを残す（JSON でない・配列でない・項目が足りないものは捨てる）", () => {
    expect(parseRecords(null)).toEqual([]);
    expect(parseRecords("{")).toEqual([]);
    expect(parseRecords('{"a":1}')).toEqual([]);
    const good = rec("j1-mock-01", 70);
    expect(parseRecords(JSON.stringify([good, { setId: "x" }, { ...good, earned: "70" }]))).toEqual([good]);
  });
});

describe("addRecord・bestOf", () => {
  it("新しい記録を先頭に足し、上限を超えたら古いものを消す", () => {
    let list: GuestRecord[] = [];
    for (let i = 0; i < MAX_RECORDS + 5; i++) list = addRecord(list, rec("j1-mock-01", i));
    expect(list).toHaveLength(MAX_RECORDS);
    expect(list[0].earned).toBe(MAX_RECORDS + 4);
  });
  it("回ごとの最高点。記録がなければ null", () => {
    const list = [rec("j1-mock-01", 40), rec("j1-mock-01", 75), rec("j1-mock-02", 90)];
    expect(bestOf(list, "j1-mock-01")).toBe(75);
    expect(bestOf(list, "j1-mock-03")).toBeNull();
  });
});
