/*
  shared/exam-display.ts（白黒反転・解答の欄の幅の決まり）の単体テスト。
  localStorage には、利用者が書き換えた値や壊れた値が入っていることがあるので、そのときも確かめます。
*/
import { describe, expect, it } from "vitest";

import { ANSWER_PANE_WIDTH, clampPaneWidth, parseInvert, parsePaneWidth } from "./exam-display";

describe("clampPaneWidth（解答の欄の幅を範囲に収める）", () => {
  it("範囲の中なら、整数にしてそのまま", () => {
    expect(clampPaneWidth(300.4)).toBe(300);
  });
  it("狭すぎる・広すぎるときは、端の値にする", () => {
    expect(clampPaneWidth(10)).toBe(ANSWER_PANE_WIDTH.min);
    expect(clampPaneWidth(9999)).toBe(ANSWER_PANE_WIDTH.max);
  });
  it("数でなければ、変えていないときの幅", () => {
    expect(clampPaneWidth(Number.NaN)).toBe(ANSWER_PANE_WIDTH.default);
  });
});

describe("parsePaneWidth（保存された幅を読む）", () => {
  it("保存されていなければ、変えていないときの幅", () => {
    expect(parsePaneWidth(null)).toBe(ANSWER_PANE_WIDTH.default);
  });
  it("数の文字列なら、範囲に収めて使う", () => {
    expect(parsePaneWidth("320")).toBe(320);
    expect(parsePaneWidth("5000")).toBe(ANSWER_PANE_WIDTH.max);
  });
  it("壊れた値・空の文字列は使わない", () => {
    expect(parsePaneWidth("abc")).toBe(ANSWER_PANE_WIDTH.default);
    expect(parsePaneWidth("")).toBe(ANSWER_PANE_WIDTH.default);
  });
});

describe("parseInvert（保存された白黒反転を読む）", () => {
  it('"1" のときだけ入', () => {
    expect(parseInvert("1")).toBe(true);
    expect(parseInvert("0")).toBe(false);
    expect(parseInvert("true")).toBe(false);
    expect(parseInvert(null)).toBe(false);
  });
});
