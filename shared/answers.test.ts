/*
  shared/answers.ts（解答・見直しチェックの形のチェック）の単体テストです。
*/
import { describe, expect, it } from "vitest";

import { parseAnswers, parseFlags } from "./answers";

describe("parseAnswers", () => {
  it("正しい解答は、そのまま返す（JSON の文字列でもよい）", () => {
    expect(parseAnswers(["ア", null], [4, 5])).toEqual(["ア", null]);
    expect(parseAnswers('["イ","オ"]', [4, 5])).toEqual(["イ", "オ"]);
  });

  it("長さが問題数と違えば断る", () => {
    expect(() => parseAnswers(["ア"], [4, 5])).toThrow();
  });

  it("記号でない値・壊れた JSON は断る", () => {
    expect(() => parseAnswers(["A", null], [4, 5])).toThrow();
    expect(() => parseAnswers("[壊れている", [4, 5])).toThrow();
    expect(() => parseAnswers({ 0: "ア" }, [4])).toThrow();
  });

  it("選択肢の範囲の外の記号は断る（4択で「オ」）", () => {
    expect(() => parseAnswers(["オ"], [4])).toThrow(/問1/);
  });
});

describe("parseFlags", () => {
  it("正しい見直しチェックは、そのまま返す", () => {
    expect(parseFlags([true, false], 2)).toEqual([true, false]);
    expect(parseFlags("[false]", 1)).toEqual([false]);
  });

  it("長さ違い・真偽値でない値は断る", () => {
    expect(() => parseFlags([true], 2)).toThrow();
    expect(() => parseFlags([1, 0], 2)).toThrow();
  });
});
