/*
  src/lib/playground-args.ts（引数の入力を値に直す関数）の単体テスト。
  確かめること：
    1. 数・文字列・true/false・未定義・配列（入れ子を含む）が、正しい値になる
    2. 全角のコンマ・かっこ・マイナス、余分な空白があっても読める
    3. 書きまちがい（閉じ忘れ・区切り忘れ・読めない言葉）は、例外を出さずに、やさしい文で知らせる
    4. parseArgs で読んだ値を、画面の表示（shared/pseudo の formatPseudoValue）で文字列に戻すと、もとの書き方になる
       （戻り値の表示に使う関数。インスタンスや小数も、トレース表と同じ形で出ることも確かめる）
*/

import { describe, expect, it } from "vitest";

import { formatPseudoValue, runPseudo, type PseudoValue } from "../../shared/pseudo";
import { ARGS_MAX_LENGTH, parseArgs } from "./playground-args";

/** 成功するはずの入力を渡して、値の並びを返す（失敗したら、その文を出してテストを失敗させる） */
function argsOf(text: string) {
  const result = parseArgs(text);
  if (!result.ok) throw new Error(`読めるはずが、読めなかった：${result.message}`);
  return result.args;
}

/** 失敗するはずの入力を渡して、利用者に見せる文を返す */
function messageOf(text: string) {
  const result = parseArgs(text);
  if (result.ok) throw new Error("読めないはずが、読めた");
  return result.message;
}

describe("parseArgs（読めるもの）", () => {
  it("何も書かれていなければ、引数なし", () => {
    expect(argsOf("")).toEqual([]);
    expect(argsOf("   ")).toEqual([]);
  });

  it("配列と数を、コンマで区切って書ける", () => {
    expect(argsOf("{3, 8, 5}, 13")).toEqual([[3, 8, 5], 13]);
  });

  it("数：整数・マイナス・小数", () => {
    expect(argsOf("3, -2, 2.5, +7, 0")).toEqual([3, -2, 2.5, 7, 0]);
  });

  it("全角のマイナス（−・－）でも、負の数になる", () => {
    expect(argsOf("−4, －5")).toEqual([-4, -5]);
  });

  it("文字列は \" で囲む（中のコンマやかっこは、文字のまま）", () => {
    expect(argsOf('"abc", "a, {b}", ""')).toEqual(["abc", "a, {b}", ""]);
  });

  it("数の形の文字列は、数ではなく文字列になる", () => {
    expect(argsOf('"3"')).toEqual(["3"]);
  });

  it("true・false・未定義", () => {
    expect(argsOf("true, false, 未定義")).toEqual([true, false, null]);
  });

  it("空の配列と、二次元配列", () => {
    expect(argsOf("{}, {{1, 2}, {3, 4}}")).toEqual([[], [[1, 2], [3, 4]]]);
  });

  it("全角のコンマ・かっこ・空白や、余分な空白があっても読める", () => {
    expect(argsOf("  ｛1，2｝　，　3  ")).toEqual([[1, 2], 3]);
  });
});

describe("parseArgs（読めないもの：例外を出さずに、文で知らせる）", () => {
  it("配列の閉じ忘れ", () => {
    expect(messageOf("{1, 2")).toContain("「}」がありません");
  });

  it("文字列の閉じ忘れ", () => {
    expect(messageOf('"abc')).toContain("「\"」がありません");
  });

  it("コンマの書き忘れ", () => {
    expect(messageOf("1 2")).toContain("「,」で区切ります");
    expect(messageOf("{1 2}")).toContain("「,」で区切ります");
  });

  it("コンマのあとに値がない", () => {
    expect(messageOf("1,")).toContain("値が足りません");
    expect(messageOf("1,,2")).toContain("値がありません");
  });

  it("変数の名前や式は書けない", () => {
    expect(messageOf("abc")).toContain("「abc」は、値として読めません");
    expect(messageOf("1+2")).toContain("値として読めません");
  });

  it("閉じかっこだけ、のような入力でも止まらない", () => {
    expect(parseArgs("}").ok).toBe(false);
    expect(parseArgs("{,}").ok).toBe(false);
  });

  it("入れ子が深すぎる入力・長すぎる入力は断る（ブラウザが重くならないように）", () => {
    expect(messageOf("{".repeat(50))).toContain("深すぎます");
    expect(messageOf("1,".repeat(ARGS_MAX_LENGTH))).toContain("長すぎます");
  });
});

describe("formatPseudoValue（shared/pseudo。画面で戻り値を出すときに使う）", () => {
  it("数・文字列・論理・未定義・配列", () => {
    expect(formatPseudoValue(3)).toBe("3");
    expect(formatPseudoValue(2.5)).toBe("2.5");
    expect(formatPseudoValue("abc")).toBe('"abc"');
    expect(formatPseudoValue(true)).toBe("true");
    expect(formatPseudoValue(null)).toBe("未定義");
    expect(formatPseudoValue([1, [2, 3], "x"])).toBe('{1, {2, 3}, "x"}');
  });

  it("parseArgs で読んだ値を文字列に戻すと、もとの書き方になる", () => {
    const text = '{3, 8, 5}, 13, "abc", true, 未定義';
    expect(argsOf(text).map(formatPseudoValue).join(", ")).toBe(text);
  });

  /**
   * 関数だけのプログラムを実行して、戻り値を返す（実行できなければテストを失敗させる）。
   *
   * @param source プログラム
   * @param name 呼ぶ関数の名前（引数なし）
   * @returns 関数の戻り値
   */
  function returnOf(source: string, name: string): PseudoValue {
    const result = runPseudo(source, { entry: { name, args: [] } });
    if (!result.ok) throw new Error(`実行できなかった：${result.error.message}`);
    return result.returnValue ?? null;
  }

  it("インスタンスを返す関数の戻り値は、トレース表と同じ形（P{v: 3}）で出る（[object Object] にならない）", () => {
    const source = ["クラス: P", "  整数型: v", "○P: mk()", "  P: p ← P()", "  p.v ← 3", "  return p"].join("\n");
    expect(formatPseudoValue(returnOf(source, "mk"))).toBe("P{v: 3}");
  });

  it("小数の戻り値は、トレース表と同じく丸めて出る（0.1 + 0.2 → 0.3）", () => {
    expect(formatPseudoValue(returnOf("○実数型: f()\n  return 0.1 + 0.2", "f"))).toBe("0.3");
  });
});
