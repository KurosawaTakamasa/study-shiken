/*
  マーカー・打ち消し線の範囲の処理（annotations.ts）と、画面の色の読み込み（color-scheme.ts）のテスト。
*/
import { describe, expect, it } from "vitest";

import { addAnnotation, removeRange, segmentsOf, type Annotation } from "./annotations";
import { colorSchemeStyle, parseColorScheme } from "./color-scheme";

describe("addAnnotation", () => {
  it("範囲にマーカーを足す", () => {
    expect(addAnnotation([], { field: "q", start: 2, end: 5 }, "marker", "green")).toEqual([
      { field: "q", start: 2, end: 5, kind: "marker", color: "green" },
    ]);
  });

  it("空の範囲は足さない", () => {
    expect(addAnnotation([], { field: "q", start: 3, end: 3 }, "strike")).toEqual([]);
  });

  it("マーカー同士が重なると、新しい色で上書きする（前のマーカーは重ならない部分だけ残る）", () => {
    const first = addAnnotation([], { field: "q", start: 0, end: 10 }, "marker", "yellow");
    const next = addAnnotation(first, { field: "q", start: 3, end: 6 }, "marker", "pink");
    expect(segmentsOf("0123456789", "q", next).map((s) => [s.text, s.marker])).toEqual([
      ["012", "yellow"],
      ["345", "pink"],
      ["6789", "yellow"],
    ]);
  });

  it("マーカーと打ち消し線は、同じ文字に両方引ける", () => {
    const marked = addAnnotation([], { field: "c0", start: 0, end: 4 }, "marker", "blue");
    const both = addAnnotation(marked, { field: "c0", start: 2, end: 4 }, "strike");
    expect(segmentsOf("abcd", "c0", both)).toEqual([
      { text: "ab", marker: "blue", strike: false },
      { text: "cd", marker: "blue", strike: true },
    ]);
  });
});

describe("removeRange", () => {
  const list: Annotation[] = [
    { field: "q", start: 0, end: 10, kind: "marker", color: "yellow" },
    { field: "c1", start: 0, end: 5, kind: "strike" },
  ];

  it("範囲にかかる部分だけを消し、はみ出した部分は残す", () => {
    expect(removeRange(list, { field: "q", start: 4, end: 6 })).toEqual([
      { field: "q", start: 0, end: 4, kind: "marker", color: "yellow" },
      { field: "q", start: 6, end: 10, kind: "marker", color: "yellow" },
      { field: "c1", start: 0, end: 5, kind: "strike" },
    ]);
  });

  it("ほかの文の印は消さない", () => {
    expect(removeRange(list, { field: "c1", start: 0, end: 5 })).toEqual([list[0]]);
  });
});

describe("segmentsOf", () => {
  it("印がない文は、1かけらのまま", () => {
    expect(segmentsOf("abc", "q", [])).toEqual([{ text: "abc", marker: null, strike: false }]);
  });

  it("文の長さをこえた範囲は、文の中に収める", () => {
    const list: Annotation[] = [{ field: "q", start: 1, end: 99, kind: "strike" }];
    expect(segmentsOf("abc", "q", list)).toEqual([
      { text: "a", marker: null, strike: false },
      { text: "bc", marker: null, strike: true },
    ]);
  });
});

describe("画面の色", () => {
  it("知らない値・空は標準として読む", () => {
    expect(parseColorScheme(null)).toBe("standard");
    expect(parseColorScheme("rainbow")).toBe("standard");
    expect(parseColorScheme("black-yellow")).toBe("black-yellow");
  });

  it("標準のときは色を入れかえず、ほかは地と文字の色を入れかえる", () => {
    expect(colorSchemeStyle("standard")).toBeUndefined();
    expect(colorSchemeStyle("blue-white")).toMatchObject({ "--color-paper": "#0b3477", "--color-ink": "#ffffff" });
  });
});
