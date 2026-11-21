/*
  src/lib/playground-trace.ts（トレース表で「値が変わったセル」を、どの行と比べて決めるか）の単体テスト。
  実際に擬似言語のプログラムを実行エンジン（traceDetail: true）で動かして、そのトレースで確かめます。
  確かめること：
    1. 同じ呼出しの中では、1つ前に記録した行と比べる（手続の外の、ふつうの行）
    2. 関数から戻って代入した行（y ← gcd(…)）は、呼ぶ前の呼び出し元の行と比べる（y に印が付く）
    3. 手続に入った最初の行は、比べる相手がない
    4. fib(n − 1) + fib(n − 2) の2つの fib のように、同じ手続を同じ深さで続けて呼んでも、別の呼出しどうしは比べない
    5. traceDetail なしのトレースでは、すぐ上の行と比べる
  2026-11-21 に、ステップ実行（TraceStepper.tsx）で使う関数のテストを足しました：
    6. stepVariables：前の手順がないとき（印なし）、値が変わったとき、新しく現れたとき
    7. whereLabel：「主」「gcd（2段目）」
*/

import { describe, expect, it } from "vitest";

import { runPseudo, type RunOptions, type TraceStep } from "../../shared/pseudo";
import { comparisonRows, stepVariables, varChanged, whereLabel } from "./playground-trace";

/** プログラムを実行して、トレースを返す（失敗したら、その文を出してテストを失敗させる） */
function traceOf(source: string, options: RunOptions = { traceDetail: true }) {
  const result = runPseudo(source, options);
  if (!result.ok) throw new Error(`実行できるはずが、失敗した：${result.error.message}`);
  return result.trace;
}

describe("comparisonRows：値を比べる相手の行", () => {
  it("手続の外だけのプログラムは、すぐ上の行と比べる（最初の行は相手なし）", () => {
    const trace = traceOf(["整数型: x ← 1", "x ← x + 1", "x ← x + 1"].join("\n"));
    expect(comparisonRows(trace)).toEqual([undefined, 0, 1]);
  });

  it("関数から戻って代入した行は、呼ぶ前の呼び出し元の行と比べる。関数に入った最初の行は相手なし", () => {
    const source = [
      "○整数型: twice(整数型: n)",
      "  整数型: r ← n × 2",
      "  return r",
      "整数型: y ← 0",
      "y ← twice(5)",
    ].join("\n");
    const trace = traceOf(source);
    // 記録の順：4行目（主）→ 2行目（twice）→ 3行目（twice）→ 5行目（主）
    expect(trace.map((step) => step.line)).toEqual([4, 2, 3, 5]);
    expect(comparisonRows(trace)).toEqual([undefined, undefined, 1, 0]);
    // 5行目の y は、0行目（y ← 0 の直後）の "0" と比べるので、「変わった」と分かる
    expect(trace[0].vars.y).toBe("0");
    expect(trace[3].vars.y).toBe("10");
  });

  it("fib(n − 1) + fib(n − 2) の2つの fib は、手続も段も同じだが、別の呼出しなので比べない", () => {
    const source = [
      "○整数型: fib(整数型: n)",
      "  if (n ≦ 1)",
      "    return n",
      "  endif",
      "  return fib(n − 1) + fib(n − 2)",
      "整数型: r ← fib(2)",
    ].join("\n");
    const trace = traceOf(source);
    const rows = comparisonRows(trace);
    // 同じ行と比べるのは、必ず同じ呼出し（call が同じ）の行だけ
    rows.forEach((base, i) => {
      if (base !== undefined) expect(trace[base].call).toBe(trace[i].call);
    });
    // fib(2) の中から呼んだ fib(1) と fib(0)：どちらも 2段目の fib だが、通し番号が違い、2つ目の最初の行は相手なし
    const second = trace.filter((step) => step.proc === "fib" && step.depth === 2);
    const calls = [...new Set(second.map((step) => step.call))];
    expect(calls).toHaveLength(2);
    const firstRowOfSecondCall = trace.findIndex((step) => step.call === calls[1]);
    expect(rows[firstRowOfSecondCall]).toBeUndefined();
  });

  it("traceDetail なしで実行したトレースは、どの行もすぐ上の行と比べる", () => {
    const source = ["○p(整数型: n)", "  n を出力する", "p(1)", "p(2)"].join("\n");
    const trace = traceOf(source, {});
    expect(comparisonRows(trace)).toEqual(trace.map((_, i) => (i === 0 ? undefined : i - 1)));
  });

  it("空のトレースには、空の配列を返す", () => {
    expect(comparisonRows([])).toEqual([]);
  });
});

/** テスト用のトレースの1行を作る（vars だけを決めればよいように） */
function step(vars: Record<string, string>, line = 1): TraceStep {
  return { line, vars };
}

describe("stepVariables：ステップ実行で見せる、その手順の変数の一覧", () => {
  it("前の手順がない（最初の手順・手続に入った最初の手順）ときは、どの変数にも印を付けない", () => {
    expect(stepVariables(step({ a: "1", b: "2" }), undefined)).toEqual([
      { name: "a", value: "1", changed: false },
      { name: "b", value: "2", changed: false },
    ]);
  });

  it("前の手順から値が変わった変数だけに印を付ける（変わらない変数には付けない）", () => {
    const prev = step({ i: "1", gokei: "0" });
    const now = step({ i: "1", gokei: "72" });
    expect(stepVariables(now, prev)).toEqual([
      { name: "i", value: "1", changed: false },
      { name: "gokei", value: "72", changed: true },
    ]);
  });

  it("前の手順にはなく、新しく現れた変数にも印を付ける", () => {
    const prev = step({ tensu: "{72, 85}" });
    const now = step({ tensu: "{72, 85}", i: "未定義", gokei: "0" });
    expect(stepVariables(now, prev).map((v) => [v.name, v.changed])).toEqual([
      ["tensu", false],
      ["i", true],
      ["gokei", true],
    ]);
  });

  it("実際の実行のトレースで、comparisonRows と組み合わせて使える（見本の「合計と平均」の最初の3手順）", () => {
    const trace = traceOf(
      ["整数型の配列: tensu ← {72, 85}", "整数型: i, gokei ← 0", "for (i を 1 から tensuの要素数 まで 1 ずつ増やす)", "  gokei ← gokei + tensu[i]", "endfor"].join("\n"),
    );
    const rows = comparisonRows(trace);
    const changedAt = (n: number) =>
      stepVariables(trace[n], rows[n] === undefined ? undefined : trace[rows[n]])
        .filter((v) => v.changed)
        .map((v) => v.name);
    expect(changedAt(0)).toEqual([]); //            1行目：比べる相手がない
    expect(changedAt(1)).toEqual(["i", "gokei"]); // 2行目：i と gokei が新しく現れた
    expect(changedAt(2)).toEqual(["i"]); //          3行目（for）：i が 1 になった
    expect(changedAt(3)).toEqual(["gokei"]); //      4行目：gokei が 72 になった
  });
});

describe("varChanged：ある変数の値が変わったか", () => {
  it("この手順で見えていない変数は、変わったことにしない", () => {
    expect(varChanged(step({ x: "1" }), step({}), "x")).toBe(false);
  });
});

describe("whereLabel：「どこ」に出す文字", () => {
  it("主プログラムは「主」、手続の中は「名前（◯段目）」、くわしい情報がなければ「主」", () => {
    expect(whereLabel({ line: 1, vars: {}, proc: null, depth: 0 })).toBe("主");
    expect(whereLabel({ line: 1, vars: {}, proc: "gcd", depth: 2 })).toBe("gcd（2段目）");
    expect(whereLabel(step({}))).toBe("主");
  });
});
