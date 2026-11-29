/*
  用語の覚え具合の読み取り（word-progress.ts）の単体テスト。
  localStorage の中身は書き換えられることがあるので、形の違うものを捨てることを確かめます。
*/
import { describe, expect, it } from "vitest";

import { parseProgress, setProgress } from "./word-progress";

const OK = { level: 1, due: "2026-11-30", seen: 1, lapses: 0, last: "2026-11-29" };

describe("parseProgress", () => {
  it("正しい形のものだけを読む", () => {
    const raw = JSON.stringify({
      array: OK,
      bad1: { ...OK, level: 9 }, // 段階が大きすぎる
      bad2: { ...OK, due: "2026-02-30" }, // ない日付
      bad3: { ...OK, seen: -1 },
      bad4: "x",
    });
    expect(parseProgress(raw)).toEqual({ array: OK });
  });
  it("壊れた文字・配列・空は空の表", () => {
    expect(parseProgress(null)).toEqual({});
    expect(parseProgress("{")).toEqual({});
    expect(parseProgress("[1]")).toEqual({});
  });
  it("今ない用語の記録は捨てる", () => {
    const raw = JSON.stringify({ array: OK, gone: OK });
    expect(parseProgress(raw, new Set(["array"]))).toEqual({ array: OK });
  });
  it("余計な項目は残さない", () => {
    expect(parseProgress(JSON.stringify({ array: { ...OK, name: "山田" } }))).toEqual({ array: OK });
  });
});

describe("setProgress", () => {
  it("新しい表を返し、前の表は書き換えない", () => {
    const before = {};
    const after = setProgress(before, "array", OK);
    expect(after).toEqual({ array: OK });
    expect(before).toEqual({});
  });
});
