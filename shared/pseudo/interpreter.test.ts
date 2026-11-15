/*
  shared/pseudo/ の実行（interpreter.ts）の単体テスト。
  入口の runPseudo() に擬似言語のプログラムを渡して、出力・戻り値・トレース・エラーが
  期待どおりになることを確かめます。

  確かめる観点は3つです。
    1. IPA の「擬似言語の記述形式」どおりに動くこと（if・while・do・for、演算子、配列、未定義）
    2. 問題プールの決まりに合うこと（配列は1から、「の商」は切り捨て、配列は参照で渡す、短絡評価）
    3. 誤ったプログラムでも例外を外に投げず、行番号つきのエラーを返すこと
       （無限ループ・終わらない再帰でブラウザが固まらないことを含む）

  期待する値は、プログラムを紙の上で1行ずつ追って（トレースして）求めたものです。
*/

import { describe, expect, it } from "vitest";

import { runPseudo } from "./index";
import type { PseudoValue, RunOptions } from "./types";

/**
 * プログラムを実行して、成功したときの結果を返す（失敗したら、エラーの文を出してテストを失敗させる）。
 * 成功を前提にしたテストで、毎回 if (result.ok) と書かなくて済むようにするための関数です。
 */
function runOk(source: string, options?: RunOptions) {
  const result = runPseudo(source, options);
  if (!result.ok) throw new Error(`成功するはずが、失敗した：${result.error.message}`);
  return result;
}

/** プログラムを実行して、失敗したときのエラーを返す（成功したらテストを失敗させる） */
function runError(source: string, options?: RunOptions) {
  const result = runPseudo(source, options);
  if (result.ok) throw new Error("失敗するはずが、成功した");
  return result.error;
}

/** 関数を1つ呼んで、戻り値を返す */
function callOf(source: string, name: string, args: PseudoValue[], options?: RunOptions) {
  return runOk(source, { ...options, entry: { name, args } }).returnValue;
}

describe("基本の文（宣言・代入・出力）", () => {
  it("宣言して代入した値を、計算して出力する", () => {
    expect(runOk("整数型: x ← 3\nx × 2 を出力する").output).toEqual(["6"]);
  });

  it("1行に複数の変数を宣言できる（初期値つきと、なしを混ぜてもよい）", () => {
    const source = ["整数型: i, s ← 0", "i ← 5", "s ← s + i", "s を出力する"].join("\n");
    expect(runOk(source).output).toEqual(["5"]);
  });

  it("× ÷ mod は ＋ － より先に計算し、かっこの中はさらに先に計算する", () => {
    expect(runOk("1 + 2 × 3 を出力する\n(1 + 2) × 3 を出力する\n7 mod 3 + 1 を出力する").output).toEqual([
      "7",
      "9",
      "2",
    ]);
  });

  it("全角の演算子（＋ − ×）でも同じように計算する", () => {
    expect(runOk("整数型: a ← 10\na − 3 ＋ 1 を出力する").output).toEqual(["8"]);
  });
});

describe("割り算（「の商」と ÷ の違い）", () => {
  it("「a ÷ b の商」は小数点以下を切り捨てた整数になる", () => {
    expect(runOk("整数型: q ← 7 ÷ 2 の商\nq を出力する").output).toEqual(["3"]);
  });

  it("「a ÷ b」は割り切れなければ小数になる（実数型の変数に入れられる）", () => {
    expect(runOk("実数型: r ← 7 ÷ 2\nr を出力する").output).toEqual(["3.5"]);
  });

  it("小数を整数型の変数に入れようとするとエラー（「の商」の書き忘れに気づける）", () => {
    const error = runError("整数型: q\nq ← 7 ÷ 2");
    expect(error.kind).toBe("runtime");
    expect(error.line).toBe(2);
  });

  it("0 で割るとエラー", () => {
    const error = runError("整数型: a ← 0\n10 ÷ a の商 を出力する");
    expect(error.kind).toBe("runtime");
    expect(error.line).toBe(2);
    expect(error.message).toContain("0 で割る");
  });
});

describe("選択（if / elseif / else）", () => {
  // 点数から評価を決める関数。上から順に条件を確かめ、最初に成り立った枝だけを実行する
  const grade = [
    "○文字列型: grade(整数型: score)",
    "  if (score ≧ 80)",
    '    return "A"',
    "  elseif (score ≧ 60)",
    '    return "B"',
    "  else",
    '    return "C"',
    "  endif",
  ].join("\n");

  it("if の条件が成り立てば、その枝を実行する", () => {
    expect(callOf(grade, "grade", [80])).toBe("A");
  });

  it("if が成り立たず elseif が成り立てば、elseif の枝を実行する", () => {
    expect(callOf(grade, "grade", [79])).toBe("B");
  });

  it("どれも成り立たなければ else の枝を実行する", () => {
    expect(callOf(grade, "grade", [59])).toBe("C");
  });
});

describe("繰返し（while / do / for）", () => {
  it("while は、条件を先に確かめる（最初から成り立たなければ1回も実行しない）", () => {
    const source = ["整数型: n ← 0", "while (n > 0)", "  n ← n − 1", '  "中" を出力する', "endwhile", "n を出力する"].join(
      "\n",
    );
    expect(runOk(source).output).toEqual(["0"]);
  });

  it("do 〜 while は、条件をあとで確かめる（必ず1回は実行する）", () => {
    const source = ["整数型: n ← 0", "do", "  n ← n + 1", "while (n < 0)", "n を出力する"].join("\n");
    expect(runOk(source).output).toEqual(["1"]);
  });

  it("for で 1 から 5 までの合計を求める", () => {
    const source = ["整数型: i, s ← 0", "for (i を 1 から 5 まで 1 ずつ増やす)", "  s ← s + i", "endfor", "s を出力する"].join(
      "\n",
    );
    expect(runOk(source).output).toEqual(["15"]);
  });

  it("for の「減らす」は、大きい数から小さい数へ進む", () => {
    const source = ["整数型: i", "for (i を 5 から 1 まで 2 ずつ減らす)", "  i を出力する", "endfor"].join("\n");
    expect(runOk(source).output).toEqual(["5", "3", "1"]);
  });

  it("for の始まりが終わりを超えていたら、1回も実行しない", () => {
    const source = ["整数型: i", "for (i を 3 から 2 まで 1 ずつ増やす)", "  i を出力する", "endfor", '"終わり" を出力する'].join(
      "\n",
    );
    expect(runOk(source).output).toEqual(["終わり"]);
  });

  it("「繰返し処理を終了する」は、いちばん内側の繰返しだけを抜ける", () => {
    const source = [
      "整数型: i, j, cnt ← 0",
      "for (i を 1 から 3 まで 1 ずつ増やす)",
      "  for (j を 1 から 3 まで 1 ずつ増やす)",
      "    if (j = 2)",
      "      繰返し処理を終了する",
      "    endif",
      "    cnt ← cnt + 1",
      "  endfor",
      "endfor",
      "cnt を出力する",
    ].join("\n");
    // 内側は j = 1 のときだけ数えて抜ける。外側は3回まわるので 3
    expect(runOk(source).output).toEqual(["3"]);
  });
});

describe("配列", () => {
  it("要素番号は 1 から始まる（設定を省いたとき）", () => {
    expect(runOk("整数型の配列: a ← {10, 20, 30}\na[1] を出力する\na[3] を出力する").output).toEqual(["10", "30"]);
  });

  it("1 から始まるとき、要素番号 0 は範囲の外のエラーになる", () => {
    const error = runError("整数型の配列: a ← {10, 20, 30}\na[0] を出力する");
    expect(error.kind).toBe("runtime");
    expect(error.line).toBe(2);
    expect(error.message).toContain("範囲の外");
  });

  it("arrayBase: 0 にすると、要素番号は 0 から始まる", () => {
    const source = "整数型の配列: a ← {10, 20, 30}\na[0] を出力する";
    expect(runOk(source, { arrayBase: 0 }).output).toEqual(["10"]);
    // 0 から始まるときは、要素数と同じ番号（3）が範囲の外になる
    expect(runError("整数型の配列: a ← {10, 20, 30}\na[3] を出力する", { arrayBase: 0 }).kind).toBe("runtime");
  });

  it("「の要素数」で要素の数が分かり、{n個の 0} で同じ値を並べた配列が作れる", () => {
    const source = ["整数型の配列: a ← {4個の 0}", "a[2] ← 7", "aの要素数 を出力する", "a を出力する"].join("\n");
    expect(runOk(source).output).toEqual(["4", "{0, 7, 0, 0}"]);
  });

  it("二次元配列は m[行, 列] で読み書きし、行数・列数が分かる", () => {
    const source = [
      "整数型の二次元配列: m ← {{1, 2, 3}, {4, 5, 6}}",
      "m[2, 1] を出力する",
      "m[1, 3] ← 9",
      "m[1, 3] を出力する",
      "mの行数 を出力する",
      "mの列数 を出力する",
    ].join("\n");
    expect(runOk(source).output).toEqual(["4", "9", "2", "3"]);
  });

  it("末尾への追加と、末尾・先頭の削除ができる（スタックとキューの問題で使う）", () => {
    const source = [
      "整数型の配列: st ← {}",
      "stの末尾 に 1 を追加する",
      "stの末尾 に 2 を追加する",
      "stの末尾 に 3 を追加する",
      "stの末尾の要素を削除する",
      "stの先頭の要素を削除する",
      "st を出力する",
    ].join("\n");
    expect(runOk(source).output).toEqual(["{2}"]);
  });

  it("配列は参照で渡す（手続の中で書き換えると、呼び出した側の配列も変わる）", () => {
    const source = [
      "○swap(整数型の配列: data, 整数型: i, 整数型: j)",
      "  整数型: tmp ← data[i]",
      "  data[i] ← data[j]",
      "  data[j] ← tmp",
      "",
      "整数型の配列: a ← {1, 2, 3}",
      "swap(a, 1, 3)",
      "a を出力する",
    ].join("\n");
    expect(runOk(source).output).toEqual(["{3, 2, 1}"]);
  });
});

describe("手続・関数", () => {
  it("偶数は足し、奇数なら 1 引く関数（SNS の「今日の1問」のプログラム）", () => {
    const source = [
      "○整数型: f(整数型の配列: a)",
      "  整数型: i, s ← 0",
      "  for (i を 1 から aの要素数 まで 1 ずつ増やす)",
      "    if (a[i] mod 2 ＝ 0)",
      "      s ← s ＋ a[i]",
      "    else",
      "      s ← s − 1",
      "    endif",
      "  endfor",
      "  return s",
    ].join("\n");
    // s：0 → −1（3）→ 7（8）→ 6（5）→ 12（6）→ 11（1）
    expect(callOf(source, "f", [[3, 8, 5, 6, 1]])).toBe(11);
  });

  it("バブルソートの交換回数（問題プール alg-0011 のプログラム）", () => {
    const source = [
      "○整数型: bubbleSort(整数型の配列: data)",
      "  整数型: i, j, tmp",
      "  整数型: cnt ← 0",
      "  for (i を dataの要素数 から 2 まで 1 ずつ減らす)",
      "    for (j を 1 から i − 1 まで 1 ずつ増やす)",
      "      if (data[j] > data[j + 1])",
      "        tmp ← data[j]",
      "        data[j] ← data[j + 1]",
      "        data[j + 1] ← tmp",
      "        cnt ← cnt + 1",
      "      endif",
      "    endfor",
      "  endfor",
      "  return cnt",
    ].join("\n");
    // {4, 1, 3, 5, 2} の「左のほうが大きい組」は (4,1) (4,3) (4,2) (3,2) (5,2) の5つ。交換の回数はこの数と同じ
    expect(callOf(source, "bubbleSort", [[4, 1, 3, 5, 2]])).toBe(5);
  });

  it("再帰（関数が自分自身を呼ぶ）で最大公約数を求める", () => {
    const source = [
      "○整数型: gcd(整数型: a, 整数型: b)",
      "  if (b = 0)",
      "    return a",
      "  endif",
      "  return gcd(b, a mod b)",
    ].join("\n");
    expect(callOf(source, "gcd", [36, 24])).toBe(12);
  });

  it("手続の中の変数は、呼出しごとに別のもの（再帰しても混ざらない）", () => {
    const source = [
      "○整数型: fact(整数型: n)",
      "  整数型: r",
      "  if (n ≦ 1)",
      "    return 1",
      "  endif",
      "  r ← fact(n − 1)",
      "  return n × r",
    ].join("\n");
    expect(callOf(source, "fact", [5])).toBe(120);
  });

  it("大域変数は、どの手続からも読み書きできる。globals で最初の値を渡せる", () => {
    const source = [
      "大域: 整数型の配列: data",
      "大域: 整数型: total ← 0",
      "",
      "○sum()",
      "  整数型: i",
      "  for (i を 1 から dataの要素数 まで 1 ずつ増やす)",
      "    total ← total + data[i]",
      "  endfor",
      "  total を出力する",
    ].join("\n");
    const result = runOk(source, { entry: { name: "sum", args: [] }, globals: { data: [3, 1, 2] } });
    expect(result.output).toEqual(["6"]);
    // 値を返さない手続なので、戻り値の項目はない
    expect(result.returnValue).toBeUndefined();
  });

  it("引数の数が合わない呼出しはエラー", () => {
    const source = ["○整数型: twice(整数型: n)", "  return n × 2", "", "twice(1, 2) を出力する"].join("\n");
    expect(runError(source).kind).toBe("runtime");
  });
});

describe("論理演算と未定義", () => {
  it("and は、左が false なら右を計算しない（短絡評価。右が 0 での割り算でもエラーにならない）", () => {
    const source = [
      "整数型: a ← 0",
      "if (a ≠ 0 and 10 ÷ a の商 > 1)",
      '  "大" を出力する',
      "else",
      '  "計算しない" を出力する',
      "endif",
    ].join("\n");
    expect(runOk(source).output).toEqual(["計算しない"]);
  });

  it("or は、左が true なら右を計算しない", () => {
    const source = ["整数型: a ← 0", "if (a = 0 or 10 ÷ a の商 > 1)", '  "成り立つ" を出力する', "endif"].join("\n");
    expect(runOk(source).output).toEqual(["成り立つ"]);
  });

  it("not は true と false を入れ替える", () => {
    expect(runOk("論理型: f ← not (1 > 2)\nf を出力する").output).toEqual(["true"]);
  });

  it("宣言しただけの変数は未定義で、「が 未定義」で確かめられる", () => {
    const source = ["整数型: x", "if (x が 未定義)", '  "まだ" を出力する', "endif", "x ← 1", "if (x が 未定義でない)", '  "入った" を出力する', "endif"].join(
      "\n",
    );
    expect(runOk(source).output).toEqual(["まだ", "入った"]);
  });

  it("未定義の変数を計算に使うとエラー", () => {
    const error = runError("整数型: x\nx + 1 を出力する");
    expect(error.kind).toBe("runtime");
    expect(error.line).toBe(2);
  });

  it("宣言していない変数を使うとエラー", () => {
    const error = runError("y ← 1");
    expect(error.kind).toBe("runtime");
    expect(error.line).toBe(1);
  });
});

describe("文字列", () => {
  it("文字数と、i 文字目の文字が取り出せる（1 文字目から数える）", () => {
    const source = ['文字列型: s ← "abc"', "sの文字数 を出力する", "s の 2 文字目の文字 を出力する"].join("\n");
    expect(runOk(source).output).toEqual(["3", "b"]);
  });
});

describe("出力の並べ方", () => {
  it("「この順に出力する」は値ごとに1つずつ、「コンマ区切りで」は1つにまとめる", () => {
    const source = ["整数型: a ← 1, b ← 2", "a と b をこの順に出力する", "a と b をこの順にコンマ区切りで出力する"].join("\n");
    expect(runOk(source).output).toEqual(["1", "2", "1,2"]);
  });
});

describe("トレース（変数の値の記録）", () => {
  it("実行した行ごとに、そのときの変数の値を残す", () => {
    const result = runOk(["整数型: x ← 1", "x ← x + 1", "x ← x × 5"].join("\n"));
    expect(result.trace).toEqual([
      { line: 1, vars: { x: "1" } },
      { line: 2, vars: { x: "2" } },
      { line: 3, vars: { x: "10" } },
    ]);
  });

  it("値の入っていない変数は「未定義」、配列は {…} の形で表す", () => {
    const result = runOk(["整数型: x", "整数型の配列: a ← {1, 2}"].join("\n"));
    expect(result.trace[1]).toEqual({ line: 2, vars: { x: "未定義", a: "{1, 2}" } });
  });

  it("上限（maxTraceSteps）を超えた分は記録しないが、実行は最後まで続ける", () => {
    const source = ["整数型: i, s ← 0", "for (i を 1 から 100 まで 1 ずつ増やす)", "  s ← s + i", "endfor", "s を出力する"].join(
      "\n",
    );
    const result = runOk(source, { maxTraceSteps: 10 });
    expect(result.trace).toHaveLength(10);
    expect(result.traceTruncated).toBe(true);
    expect(result.output).toEqual(["5050"]);
  });
});

describe("止まらないプログラムと、文法の誤り", () => {
  it("無限ループは、文の数の上限で止めて知らせる（そこまでの出力は返す）", () => {
    const source = ['"前" を出力する', "整数型: n ← 0", "while (true)", "  n ← n + 1", "endwhile"].join("\n");
    const result = runPseudo(source, { maxSteps: 1000 });
    expect(result.ok).toBe(false);
    if (result.ok) return; // ここから下では、失敗したときの形（error がある）として扱える
    expect(result.error.kind).toBe("limit");
    expect(result.output).toEqual(["前"]);
  });

  it("終わらない再帰は、呼出しの深さの上限で止めて知らせる", () => {
    const source = ["○整数型: f(整数型: n)", "  return f(n + 1)"].join("\n");
    const result = runPseudo(source, { entry: { name: "f", args: [1] } });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.kind).toBe("limit");
  });

  it("endif がないと、実行する前に文法の誤りとして知らせる（何も出力しない）", () => {
    const source = ['"前" を出力する', "if (1 = 1)", '  "中" を出力する'].join("\n");
    const result = runPseudo(source);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.kind).toBe("syntax");
    expect(result.output).toEqual([]);
    // 利用者に見せる文は「◯行目：」で始まる
    expect(result.error.message).toMatch(/^\d+行目：/);
  });

  it("エラーで止まっても、そこまでの出力とトレースは返す", () => {
    const source = ["整数型の配列: a ← {1, 2}", "a[1] を出力する", "a[5] を出力する"].join("\n");
    const result = runPseudo(source);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.output).toEqual(["1"]);
    expect(result.error.line).toBe(3);
    expect(result.trace.length).toBeGreaterThan(0);
  });

  it("存在しない手続・関数を entry に指定するとエラー（例外は外に出ない）", () => {
    const result = runPseudo("整数型: x ← 1", { entry: { name: "nothing", args: [] } });
    expect(result.ok).toBe(false);
  });
});
