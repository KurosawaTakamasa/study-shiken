/*
  用語の記録の読み方（word-progress.ts の parseProgress）の単体テスト。
  localStorage の中身は書き換えられることがあるので、壊れた文字・形の違う記録でも、画面が止まらないことを確かめます。
*/
import { describe, expect, it } from "vitest";

import { parseProgress } from "./word-progress";

describe("parseProgress", () => {
  it("正しい形の記録を読む", () => {
    const raw = JSON.stringify({ atp: { box: 2, due: 10, right: 2, wrong: 0, last: 5 } });
    expect(parseProgress(raw)).toEqual({ atp: { box: 2, due: 10, right: 2, wrong: 0, last: 5 } });
  });

  it("空・壊れた文字・形の違うものは、空の記録にする", () => {
    expect(parseProgress(null)).toEqual({});
    expect(parseProgress("{こわれた")).toEqual({});
    expect(parseProgress("[1,2,3]")).toEqual({});
  });

  it("今のデータにない用語の記録は捨てる", () => {
    const raw = JSON.stringify({ atp: { box: 1, due: 1, right: 1, wrong: 0, last: 1 }, old: { box: 1, due: 1, right: 1, wrong: 0, last: 1 } });
    expect(Object.keys(parseProgress(raw, new Set(["atp"])))).toEqual(["atp"]);
  });
});
