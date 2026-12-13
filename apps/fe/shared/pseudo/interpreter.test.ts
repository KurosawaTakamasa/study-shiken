/*
  shared/pseudo/ の実行（interpreter.ts）の単体テスト。
  入口の runPseudo() に擬似言語のプログラムを渡して、出力・戻り値・トレース・エラーが
  期待どおりになることを確かめます。

  確かめる観点は3つです。
    1. IPA の「擬似言語の記述形式」どおりに動くこと（if・while・do・for、演算子、配列、未定義）
    2. 問題プールの決まりに合うこと（配列は1から、「の商」は切り捨て、配列は参照で渡す、短絡評価）
    3. 誤ったプログラムでも例外を外に投げず、行番号つきのエラーを返すこと
       （無限ループ・終わらない再帰でブラウザが固まらないことを含む）
    4. クラス（インスタンス・メンバ変数・メソッド）が動くこと。問題プールの、クラスを使う問題の例も実際に動かす

  期待する値は、プログラムを紙の上で1行ずつ追って（トレースして）求めたものです。
*/

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { formatPseudoValue, runPseudo } from "./index";
import type { PseudoClassDef, PseudoValue, RunOptions } from "./types";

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

/*
  ここから下は、クラス（オブジェクト指向）のテストです。

  問題プールでは、クラスの宣言はプログラムの中に書かれず、問題文の表や文章で説明されます。
  そこで、その説明を「設定の classes」（types.ts の PseudoClassDef）に書き写して渡します。
  下の LIST_ELEMENT は、alg-0023 などの表「クラス ListElement のメンバ変数」と、
  文「ListElement(x) は，val が x で next が未定義の要素を生成する」を書き写したものです。
*/
const LIST_ELEMENT: PseudoClassDef = {
  name: "ListElement",
  fields: [
    { name: "val", type: "整数型" },
    { name: "next", type: "ListElement" },
  ],
  constructorParams: [{ name: "x", type: "整数型", field: "val" }],
};

/**
 * 整数の並びから、画面側が渡す形（JSON で書ける形）の単方向リストを作る。
 * 例：[1, 2] → 「val が 1 の要素」の next が「val が 2 の要素」。空の並びなら null（未定義）
 */
function listOf(values: number[]): PseudoValue {
  let head: PseudoValue = null;
  // 後ろの要素から順に作って、前につないでいく
  for (let i = values.length - 1; i >= 0; i -= 1) {
    head = { kind: "instance", className: "ListElement", fields: { val: values[i], next: head } };
  }
  return head;
}

/** リストを先頭からたどって、値を配列にして返す関数（擬似言語）。リストの中身を確かめるために、テストのプログラムの後ろに足す */
const TO_ARRAY = [
  "○整数型の配列: toArray(ListElement: head)",
  "  整数型の配列: out ← {}",
  "  ListElement: p ← head",
  "  while (p が 未定義でない)",
  "    outの末尾 に p.val を追加する",
  "    p ← p.next",
  "  endwhile",
  "  return out",
].join("\n");

describe("クラス（インスタンス・メンバ変数・メソッド）", () => {
  it("リストの末尾に要素を追加して、先頭から順にたどれる", () => {
    const source = [
      "大域: ListElement: listHead",
      "",
      "○append(整数型: x)",
      "  ListElement: e ← ListElement(x)",
      "  ListElement: p",
      "  if (listHead が 未定義)",
      "    listHead ← e",
      "  else",
      "    p ← listHead",
      "    while (p.next が 未定義でない)",
      "      p ← p.next",
      "    endwhile",
      "    p.next ← e",
      "  endif",
      "",
      "○main()",
      "  ListElement: p",
      "  append(3)",
      "  append(8)",
      "  append(5)",
      "  p ← listHead",
      "  while (p が 未定義でない)",
      "    p.val を出力する",
      "    p ← p.next",
      "  endwhile",
      "  listHead.next.next.val を出力する",
    ].join("\n");
    const result = runOk(source, { classes: [LIST_ELEMENT], entry: { name: "main", args: [] } });
    expect(result.output).toEqual(["3", "8", "5", "5"]);
  });

  it("インスタンスは参照：代入しても複製されず、同じインスタンスを指す", () => {
    const source = [
      "ListElement: a ← ListElement(1)",
      "ListElement: b ← a",
      "ListElement: c ← ListElement(1)",
      "b.val ← 9",
      "a.val を出力する", // b を通して書き換えたので、a から見ても 9
      "c.val を出力する", // c は別のインスタンスなので、1 のまま
      "(a = b) を出力する", // 同じインスタンスを指している
      "(a = c) を出力する", // 中身が同じでも、別のインスタンスなら等しくない
      "(a と b が同じ要素を参照している) を出力する",
    ].join("\n");
    expect(runOk(source, { classes: [LIST_ELEMENT] }).output).toEqual(["9", "1", "true", "false", "true"]);
  });

  it("手続にインスタンスを渡して中で書き換えると、呼び出した側からも変わって見える", () => {
    const source = [
      "○setVal(ListElement: e, 整数型: v)",
      "  e.val ← v",
      "",
      "ListElement: a ← ListElement(1)",
      "setVal(a, 7)",
      "a.val を出力する",
    ].join("\n");
    expect(runOk(source, { classes: [LIST_ELEMENT] }).output).toEqual(["7"]);
  });

  it("「が 未定義」「が 未定義でない」「= 未定義」で、参照があるかを確かめられる", () => {
    const source = [
      "ListElement: p ← ListElement(1)",
      "(p.next が 未定義) を出力する",
      "(p が 未定義でない) を出力する",
      "(p.next = 未定義) を出力する",
      "p ← 未定義",
      "(p が 未定義) を出力する",
    ].join("\n");
    expect(runOk(source, { classes: [LIST_ELEMENT] }).output).toEqual(["true", "true", "true", "true"]);
  });

  it("未定義の参照のメンバ変数を読むと、行番号つきのエラーになる", () => {
    const source = ["ListElement: p ← ListElement(1)", "p ← p.next", "p.val を出力する"].join("\n");
    const error = runError(source, { classes: [LIST_ELEMENT] });
    expect(error.kind).toBe("runtime");
    expect(error.line).toBe(3);
    expect(error.message).toMatch(/^3行目：p は未定義/);
  });

  it("未定義の参照のメンバ変数に代入しても、メソッドを呼んでも、エラーになる", () => {
    const assignError = runError("ListElement: p\np.val ← 1", { classes: [LIST_ELEMENT] });
    expect(assignError.line).toBe(2);
    expect(assignError.message).toContain("未定義");
    const chainError = runError("ListElement: p ← ListElement(1)\np.next.val ← 1", { classes: [LIST_ELEMENT] });
    expect(chainError.message).toContain("p.next は未定義");
    const callError = runError("ListElement: p\np.show()", { classes: [LIST_ELEMENT] });
    expect(callError.line).toBe(2);
  });

  it("クラスにないメンバ変数・型の合わない値・定義のないクラスは、エラーになる", () => {
    const options = { classes: [LIST_ELEMENT] };
    expect(runError("ListElement: p ← ListElement(1)\np.value を出力する", options).message).toContain("メンバ変数 value はありません");
    expect(runError('ListElement: p ← ListElement(1)\np.val ← "a"', options).line).toBe(2);
    expect(runError("ListElement: p ← 3", options).kind).toBe("runtime");
    expect(runError("ListElement: p ← ListElement(1, 2)", options).message).toContain("引数");
    // クラスの定義を渡していないとき
    expect(runError("ListElement: p ← ListElement(1)").message).toContain("クラス");
  });

  it("トレースと出力では、インスタンスを「クラス名{メンバ変数: 値}」の形で表す", () => {
    const source = ["ListElement: p ← ListElement(5)", "p を出力する", "p.next ← ListElement(6)"].join("\n");
    const result = runOk(source, { classes: [LIST_ELEMENT] });
    expect(result.output).toEqual(["ListElement{val: 5, next: 未定義}"]);
    expect(result.trace[0]).toEqual({ line: 1, vars: { p: "ListElement{val: 5, next: 未定義}" } });
    expect(result.trace[2].vars.p).toBe("ListElement{val: 5, next: ListElement{val: 6, next: 未定義}}");
  });

  it("循環するリストでも、トレースと出力が止まる（たどって自分に戻るところは「…」と省く）", () => {
    const source = [
      "ListElement: a ← ListElement(1)",
      "ListElement: b ← ListElement(2)",
      "a.next ← b",
      "b.next ← a", // a → b → a → … と、限りなく続く
      "a を出力する",
    ].join("\n");
    const result = runOk(source, { classes: [LIST_ELEMENT] });
    const shown = "ListElement{val: 1, next: ListElement{val: 2, next: ListElement{…}}}";
    expect(result.output).toEqual([shown]);
    expect(result.trace[3].vars.a).toBe(shown);
    // 自分自身を指すインスタンス
    const self = runOk("ListElement: a ← ListElement(1)\na.next ← a\na を出力する", { classes: [LIST_ELEMENT] });
    expect(self.output).toEqual(["ListElement{val: 1, next: ListElement{…}}"]);
  });

  it("長いリストは、3段目まで書いて、その先を「…」と省く", () => {
    const source = "大域: ListElement: listHead\n\n○ListElement: get()\n  return listHead";
    const result = runOk(source, {
      classes: [LIST_ELEMENT],
      globals: { listHead: listOf([1, 2, 3, 4, 5]) },
      entry: { name: "get", args: [] },
    });
    const shown =
      "ListElement{val: 1, next: ListElement{val: 2, next: ListElement{val: 3, next: ListElement{…}}}}";
    expect(result.trace[result.trace.length - 1].vars.listHead).toBe(shown);
    // 戻り値のインスタンスは、formatPseudoValue で同じ形の文字列にできる
    expect(formatPseudoValue(result.returnValue ?? null)).toBe(shown);
  });

  it("配列の要素にインスタンスを入れられる（要素は参照なので、変数から書き換えると配列からも変わって見える）", () => {
    const source = [
      "ListElement: a ← ListElement(1)",
      "ListElementの配列: list ← {a, ListElement(2)}",
      "listの末尾 に a を追加する",
      "a.val ← 10",
      "list[1].val を出力する",
      "list[2].val を出力する",
      "list[3].val を出力する",
      "list[2].val ← list[2].val + 5",
      "list[2].val を出力する",
    ].join("\n");
    expect(runOk(source, { classes: [LIST_ELEMENT] }).output).toEqual(["10", "2", "10", "7"]);
    // クラスの配列に、数は入れられない
    expect(runError("ListElementの配列: list ← {}\nlistの末尾 に 3 を追加する", { classes: [LIST_ELEMENT] }).line).toBe(2);
  });

  it("画面側から、引数にインスタンスを渡せる（渡した元の値は、実行中の書き換えで変わらない）", () => {
    const source = ["○整数型: sum(ListElement: head)", "  整数型: s ← 0", "  ListElement: p ← head", "  while (p が 未定義でない)", "    s ← s + p.val", "    p.val ← 0", "    p ← p.next", "  endwhile", "  return s"].join("\n");
    const list = listOf([1, 2, 3]);
    expect(callOf(source, "sum", [list], { classes: [LIST_ELEMENT] })).toBe(6);
    expect(list).toEqual(listOf([1, 2, 3]));
    // クラスにないメンバ変数を書いた値は、エラーになる
    const bad: PseudoValue = { kind: "instance", className: "ListElement", fields: { value: 1 } };
    expect(runError(source, { classes: [LIST_ELEMENT], entry: { name: "sum", args: [bad] } }).message).toContain("value");
  });
});

describe("クラスの定義を、設定（classes）で外から渡す", () => {
  /** alg-0044 の説明を書き写したもの：value が 0 のインスタンスを作る。add(n) は value に n を加える */
  const COUNTER: PseudoClassDef = {
    name: "Counter",
    fields: [{ name: "value", type: "整数型", init: 0 }],
    methods: ["○add(整数型: n)", "  value ← value + n", "", "○整数型: doubled()", "  return value × 2"].join("\n"),
  };

  it("メンバ変数の最初の値（init）と、メソッド（methods）を渡せる", () => {
    const source = ["Counter: c ← Counter()", "c.add(3)", "c.add(4)", "c.value を出力する", "c.doubled() + 1 を出力する"].join("\n");
    expect(runOk(source, { classes: [COUNTER] }).output).toEqual(["7", "15"]);
  });

  it("外から渡したメソッドの中の文は、トレースに記録しない（呼び出した行の結果には反映される）", () => {
    const result = runOk("Counter: c ← Counter()\nc.add(3)", { classes: [COUNTER] });
    expect(result.trace).toEqual([
      { line: 1, vars: { c: "Counter{value: 0}" } },
      { line: 2, vars: { c: "Counter{value: 3}" } },
    ]);
  });

  it("外から渡したメソッドの中で起きたエラーは、呼び出した行のエラーとして返す", () => {
    const divider: PseudoClassDef = {
      name: "Divider",
      fields: [{ name: "base", type: "整数型", init: 10 }],
      methods: "○整数型: over(整数型: n)\n  return base ÷ n の商",
    };
    const error = runError("Divider: d ← Divider()\n\nd.over(0) を出力する", { classes: [divider] });
    expect(error.line).toBe(3);
    expect(error.message).toMatch(/^3行目：Divider\.over の中で/);
    expect(error.message).toContain("0 で割る");
  });

  it("配列の初期値は、インスタンスごとに別の配列になる", () => {
    const bag: PseudoClassDef = {
      name: "Bag",
      fields: [{ name: "items", type: "整数型の配列", init: [] }],
      methods: "○put(整数型: x)\n  itemsの末尾 に x を追加する",
    };
    const source = ["Bag: a ← Bag()", "Bag: b ← Bag()", "a.put(1)", "a.put(2)", "b.put(9)", "a.items を出力する", "b.itemsの要素数 を出力する", "a.items[2] を出力する"].join("\n");
    expect(runOk(source, { classes: [bag] }).output).toEqual(["{1, 2}", "1", "2"]);
  });

  it("定義の誤り（型が読めない、入れる先のメンバ変数がない、メソッドの文法の誤り）は、実行する前に知らせる", () => {
    const run = (def: PseudoClassDef) => runError("整数型: x ← 1", { classes: [def] });
    expect(run({ name: "A", fields: [{ name: "v", type: "せいすう" }] }).message).toContain("クラス A のメンバ変数 v");
    expect(
      run({ name: "A", fields: [{ name: "v", type: "整数型" }], constructorParams: [{ name: "x", type: "整数型", field: "w" }] }).message,
    ).toContain("メンバ変数にありません");
    expect(run({ name: "A", fields: [], methods: "○f()\n  if (1 = 1)\n    return" }).message).toContain("クラス A のメソッド");
    // 同じクラスを、プログラムと設定の両方で定義した
    expect(runError("クラス: Counter\n  整数型: value", { classes: [COUNTER] }).message).toContain("2回定義");
  });
});

describe("クラスを、プログラムの中で宣言する（クラス: 名前）", () => {
  const ACCOUNT = [
    "クラス: Account",
    "  文字列型: owner",
    "  整数型: balance ← 0",
    "  整数型の配列: history ← {}",
    "",
    "  ○Account(文字列型: name)",
    "    owner ← name",
    "",
    "  ○deposit(整数型: amount)",
    "    balance ← balance + amount",
    "    historyの末尾 に amount を追加する",
    "",
    "  ○論理型: withdraw(整数型: amount)",
    "    if (amount > balance)",
    "      return false",
    "    endif",
    "    deposit(−amount)", // 同じクラスのメソッドは、名前だけで呼べる
    "    return true",
    "",
  ].join("\n");

  it("メンバ変数・コンストラクタ・メソッドを宣言して、メソッドで状態を変えられる", () => {
    const source = [
      ACCOUNT,
      'Account: a ← Account("黒澤")',
      "a.deposit(100)",
      "a.withdraw(30) を出力する",
      "a.withdraw(500) を出力する", // 残高より多いので、引き出せない（状態は変わらない）
      "a.owner と a.balance をこの順に出力する",
      "a.history を出力する",
      "a.historyの要素数 を出力する",
    ].join("\n");
    expect(runOk(source).output).toEqual(["true", "false", "黒澤", "70", "{100, -30}", "2"]);
  });

  it("インスタンスごとに、別々のメンバ変数をもつ", () => {
    const source = [ACCOUNT, 'Account: a ← Account("A")', 'Account: b ← Account("B")', "a.deposit(5)", "b.deposit(8)", "b.deposit(1)", "a.balance と b.balance をこの順に出力する"].join("\n");
    expect(runOk(source).output).toEqual(["5", "9"]);
  });

  it("メソッドの中のトレースには、引数と、自分のメンバ変数が並ぶ", () => {
    const source = ["クラス: Counter", "  整数型: value ← 0", "  ○add(整数型: n)", "    value ← value + n", "", "Counter: c ← Counter()", "c.add(3)"].join("\n");
    const result = runOk(source);
    expect(result.trace).toEqual([
      { line: 6, vars: { c: "Counter{value: 0}" } },
      { line: 4, vars: { n: "3", value: "3" } }, // メソッドの中：引数 n と、メンバ変数 value
      { line: 7, vars: { c: "Counter{value: 3}" } },
    ]);
  });

  it("メンバ変数の型に合わない値は入れられない。値を返さないメソッドは式の中で使えない", () => {
    const base = ["クラス: Counter", "  整数型: value ← 0", "  ○add(整数型: n)", "    value ← value + n", "", "Counter: c ← Counter()"].join("\n");
    const typeError = runError(`${base}\nc.value ← 2.5`);
    expect(typeError.line).toBe(7);
    expect(runError(`${base}\n整数型: x ← c.add(1)`).message).toContain("値を返さない");
    expect(runError(`${base}\nc.reset()`).message).toContain("メソッド reset はありません");
  });

  it("文法の誤り：中身のないクラス、手続の中に書いたクラス、同じ名前のメンバ", () => {
    const syntaxKind = (source: string) => runError(source).kind;
    expect(syntaxKind("クラス: Empty\n整数型: x ← 1")).toBe("syntax");
    expect(syntaxKind("○main()\n  クラス: Inner\n    整数型: x")).toBe("syntax");
    expect(syntaxKind("クラス: A\n  整数型: x\n  整数型: x")).toBe("syntax");
    expect(syntaxKind("クラス: A\n  整数型: x\n  x ← 1")).toBe("syntax");
  });
});

describe("問題プールの、クラスを使う問題を動かす", () => {
  /*
    問題の本文（content/questions/body）からプログラムを読み込み、問題文の説明どおりのクラスの定義を渡して、
    問題文の例を実際に動かします。期待する値は、プログラムを1行ずつ追って求めたものです
    （正解のファイル content/questions/key は読んでいません）。
  */

  /** 問題の本文から、プログラム（最初の t: "code" のブロック）を取り出す */
  function programOf(id: string): string {
    // __dirname はこのファイルがあるフォルダー（shared/pseudo）。2つ上がリポジトリの一番上
    const path = join(__dirname, "..", "..", "content", "questions", "body", `${id}.json`);
    const question = JSON.parse(readFileSync(path, "utf8")) as { blocks: { t: string; text?: string }[] };
    const code = question.blocks.find((block) => block.t === "code");
    if (!code || code.text === undefined) throw new Error(`${id} にプログラムがありません`);
    return code.text;
  }

  it("alg-0044（インスタンスの参照）：a と b は同じ Counter を指す", () => {
    // 説明：「Counter() は value が 0 のインスタンスを生成する。メソッド add(n) は value に n を加える」
    const counter: PseudoClassDef = {
      name: "Counter",
      fields: [{ name: "value", type: "整数型", init: 0 }],
      methods: "○add(整数型: n)\n  value ← value + n",
    };
    const result = runOk(programOf("alg-0044"), { classes: [counter], entry: { name: "main", args: [] } });
    // a・b が指す Counter：3 → 8。c の Counter：8（a.value を加える）→ b ← c のあと b.add(1) で 9
    expect(result.output).toEqual(["8", "9"]);
  });

  it("alg-0139（新しいインスタンスを返すメソッドと、自分を書き換えるメソッド）", () => {
    const point: PseudoClassDef = {
      name: "Point",
      fields: [
        { name: "x", type: "整数型" },
        { name: "y", type: "整数型" },
      ],
      constructorParams: [
        { name: "x0", type: "整数型", field: "x" },
        { name: "y0", type: "整数型", field: "y" },
      ],
      methods: [
        "○shift(整数型: dx, 整数型: dy)",
        "  x ← x + dx",
        "  y ← y + dy",
        "",
        "○Point: shifted(整数型: dx, 整数型: dy)",
        "  return Point(x + dx, y + dy)",
      ].join("\n"),
    };
    const result = runOk(programOf("alg-0139"), { classes: [point], entry: { name: "main", args: [] } });
    // p=(1,2)、q は p と同じ、r=(4,2) → q.shift(0,4) で p=(1,6) → r=(5,3) → q は新しい (5,1) → p.shift(5,0) で p=(6,6)
    expect(result.output).toEqual(["6", "6", "5", "1"]);
  });

  it("alg-0111（差が大きい箇所への要素の補充）：10 → 13 → 30 に fill(5)", () => {
    const source = [programOf("alg-0111"), "", TO_ARRAY, "", "○整数型の配列: test()", "  fill(5)", "  return toArray(listHead)"].join("\n");
    const result = runOk(source, {
      classes: [LIST_ELEMENT],
      globals: { listHead: listOf([10, 13, 30]) },
      entry: { name: "test", args: [] },
    });
    // 13 と 30 の間に 21、13 と 21 の間に 17、21 と 30 の間に 25 が入る
    expect(result.returnValue).toEqual([10, 13, 17, 21, 25, 30]);
    // while の中の if（プログラムの7行目）は、8 回実行される
    expect(result.trace.filter((step) => step.line === 7).length).toBe(8);
  });

  it("alg-0115（循環の検出）：80 の次が 30 に戻るリストの、循環の長さ", () => {
    const source = [
      programOf("alg-0115"),
      "",
      "○整数型: test()",
      "  ListElementの配列: e ← {}",
      "  整数型: i",
      "  for (i を 1 から 8 まで 1 ずつ増やす)",
      "    eの末尾 に ListElement(i × 10) を追加する",
      "  endfor",
      "  for (i を 1 から 7 まで 1 ずつ増やす)",
      "    e[i].next ← e[i + 1]",
      "  endfor",
      "  e[8].next ← e[3]", // 値が 80 の要素の next が、値が 30 の要素を参照する
      "  return loopLength(e[1])",
    ].join("\n");
    const result = runOk(source, { classes: [LIST_ELEMENT], entry: { name: "test", args: [] } });
    // 循環は 30 → 40 → 50 → 60 → 70 → 80 の 6 個
    expect(result.returnValue).toBe(6);
    // slow と fast が初めて同じ要素を参照するのは、値が 70 の要素（11行目の if が真になった直後の 12行目）
    const met = result.trace.find((step) => step.line === 12);
    expect(met?.vars.slow.startsWith("ListElement{val: 70,")).toBe(true);
  });

  it("alg-0141（同じ商品を参照する注文）：配列の要素・メンバ変数にインスタンスを入れる", () => {
    const item: PseudoClassDef = {
      name: "Item",
      fields: [
        { name: "name", type: "文字列型" },
        { name: "stock", type: "整数型" },
      ],
      constructorParams: [
        { name: "nm", type: "文字列型", field: "name" },
        { name: "s", type: "整数型", field: "stock" },
      ],
    };
    const order: PseudoClassDef = {
      name: "Order",
      fields: [
        { name: "item", type: "Item" },
        { name: "qty", type: "整数型" },
        { name: "filled", type: "整数型", init: 0 },
      ],
      constructorParams: [
        { name: "it", type: "Item", field: "item" },
        { name: "q", type: "整数型", field: "qty" },
      ],
    };
    const result = runOk(programOf("alg-0141"), { classes: [item, order], entry: { name: "main", args: [] } });
    // 1回目：注文1（ペン2）、注文3（ペン2）、注文5（ノート1）。2回目：注文2にノートの残り2、注文4にペンの残り1
    expect(result.output).toEqual(["2", "2", "2", "1", "1"]);
  });

  it("alg-0145（浅いコピーと深いコピー）：メンバ変数が配列。コンストラクタを擬似言語で書いて渡す", () => {
    const box: PseudoClassDef = {
      name: "Box",
      fields: [{ name: "v", type: "整数型" }],
      constructorParams: [{ name: "x", type: "整数型", field: "v" }],
    };
    const pack: PseudoClassDef = {
      name: "Pack",
      fields: [{ name: "items", type: "Boxの配列", init: [] }],
      methods: [
        "○Pack(整数型: n)",
        "  整数型: i",
        "  for (i を 1 から n まで 1 ずつ増やす)",
        "    itemsの末尾 に Box(0) を追加する",
        "  endfor",
        "",
        "○Pack: copyShallow()",
        "  Pack: c ← Pack(0)",
        "  整数型: i",
        "  for (i を 1 から itemsの要素数 まで 1 ずつ増やす)",
        "    c.itemsの末尾 に items[i] を追加する",
        "  endfor",
        "  return c",
        "",
        "○Pack: copyDeep()",
        "  Pack: c ← Pack(0)",
        "  整数型: i",
        "  for (i を 1 から itemsの要素数 まで 1 ずつ増やす)",
        "    c.itemsの末尾 に Box(items[i].v) を追加する",
        "  endfor",
        "  return c",
      ].join("\n"),
    };
    const result = runOk(programOf("alg-0145"), { classes: [box, pack], entry: { name: "main", args: [] } });
    // q は p と同じ Box を指すので p.items[1].v は 5。q.items[3] の付け替えは q の配列だけなので p.items[3].v は 30 のまま。
    // r.items[2].v は 10 + 1 = 11 になり、q.items[3] を通して 11 + 30 = 41 になる
    expect(result.output).toEqual(["5", "20", "30", "41"]);
  });

  it("alg-0140（2つの水槽）：値を返すメソッドの戻り値を、別のメソッドの引数にする", () => {
    // 説明の表：Tank(c) は capacity が c、amount が 0。pour(v) はあふれた量を返す。drain(v) は負にならないように引く
    const tank: PseudoClassDef = {
      name: "Tank",
      fields: [
        { name: "capacity", type: "整数型" },
        { name: "amount", type: "整数型", init: 0 },
      ],
      constructorParams: [{ name: "c", type: "整数型", field: "capacity" }],
      methods: [
        "○整数型: pour(整数型: v)",
        "  amount ← amount + v",
        "  if (amount > capacity)",
        "    整数型: over ← amount − capacity",
        "    amount ← capacity",
        "    return over",
        "  endif",
        "  return 0",
        "",
        "○drain(整数型: v)",
        "  amount ← amount − v",
        "  if (amount < 0)",
        "    amount ← 0",
        "  endif",
      ].join("\n"),
    };
    const result = runOk(programOf("alg-0140"), {
      classes: [tank],
      entry: { name: "simulate", args: [[6, 7, 3, 9, 8]] },
    });
    // i=2 で a から 3 あふれ（b は 3）、排水で a=5・b=1。i=4 で a から 7 あふれ、b から 2 あふれる。
    // 排水で a=5・b=4。i=5 で a から 3 あふれ、b から 1 あふれる。合計 2 + 1 = 3
    expect(result.returnValue).toBe(3);
  });

  it("alg-0142（承認者の連鎖）：メンバ変数が同じクラスの参照で、未定義で終わる", () => {
    const approver: PseudoClassDef = {
      name: "Approver",
      fields: [
        { name: "limit", type: "整数型" },
        { name: "boss", type: "Approver" },
        { name: "absent", type: "論理型", init: false },
        { name: "count", type: "整数型", init: 0 },
      ],
      constructorParams: [
        { name: "m", type: "整数型", field: "limit" },
        { name: "up", type: "Approver", field: "boss" },
      ],
    };
    const result = runOk(programOf("alg-0142"), { classes: [approver], entry: { name: "main", args: [] } });
    // 10→b、25→c、40→e、60→d、（c が不在）25→d、120→却下、70→d
    expect(result.output).toEqual(["1", "1", "3", "1"]);
  });

  it("alg-0143（センサと警報器）：メンバ変数の配列の要素のメソッドを呼ぶ（s.listeners[k].receive(v)）", () => {
    const alarm: PseudoClassDef = {
      name: "Alarm",
      fields: [
        { name: "level", type: "整数型" },
        { name: "hits", type: "整数型", init: 0 },
      ],
      constructorParams: [{ name: "lv", type: "整数型", field: "level" }],
      methods: "○receive(整数型: v)\n  if (v ≧ level)\n    hits ← hits + 1\n  endif",
    };
    const sensor: PseudoClassDef = {
      name: "Sensor",
      fields: [
        { name: "listeners", type: "Alarmの配列", init: [] },
        { name: "last", type: "整数型", init: 0 },
      ],
      methods: "○add(Alarm: a)\n  listenersの末尾 に a を追加する",
    };
    const result = runOk(programOf("alg-0143"), { classes: [alarm, sensor], entry: { name: "main", args: [] } });
    // a1 は 6 と 9 で 2 回。a2 は s2 に2回登録されているので、8 で 2 回、9 で s1 から1回と s2 から 2 回の計 5 回
    expect(result.output).toEqual(["2", "5"]);
  });

  it("alg-0144（二重扉）：論理型を返すメソッドと、文字列型のメンバ変数", () => {
    /** 「state が from のとき、state を to にして true を返す。それ以外は false」のメソッドを作る */
    const toggle = (name: string, from: string, to: string) =>
      `○論理型: ${name}()\n  if (state が "${from}" と等しい)\n    state ← "${to}"\n    return true\n  endif\n  return false`;
    const door: PseudoClassDef = {
      name: "Door",
      fields: [
        { name: "state", type: "文字列型", init: "閉" },
        { name: "fails", type: "整数型", init: 0 },
      ],
      methods: [
        toggle("open", "閉", "開"),
        toggle("close", "開", "閉"),
        toggle("lock", "閉", "施錠"),
        toggle("unlock", "施錠", "閉"),
      ].join("\n\n"),
    };
    const result = runOk(programOf("alg-0144"), { classes: [door], entry: { name: "main", args: [] } });
    // X の失敗：2回目（開いているのに施錠）、7回目・11回目（Y が開いている）。Y の失敗：3回目、6回目
    expect(result.output).toEqual(["3", "2", "施錠", "開"]);
  });

  it("alg-0249（別々のクラスの同じ名前のメソッドが、1つのプログラムに並ぶ形）：そのままでは止まり、クラスごとに分ける方法を知らせる。分ければ動く（2026-12-13）", () => {
    /*
      問題文のプログラム1は、Source の next と Filter の next を「// クラス … のメソッド」の注釈で区別して並べている。
      注釈だけでどのクラスのメソッドかを決めるのは、注釈の書き方が問題ごとに違うので、エンジンではしない。
      代わりに、エラーの文で「クラス: 名前」で分ける書き方を知らせる（/playground に貼った人が直せるように）
    */
    const twoNexts = ["○整数型: next()   // クラス Source のメソッド", "  return 1", "", "○整数型: next()   // クラス Filter のメソッド", "  return 2"].join("\n");
    const error = runError(twoNexts);
    expect(error.kind).toBe("syntax");
    expect(error.line).toBe(4);
    expect(error.message).toContain("next が2回宣言されています");
    expect(error.message).toContain("「クラス: 名前」");

    // 説明どおりにクラスごとに分けて書けば動く（Filter の条件は、問題文の説明「m の倍数でない値は、返さずに捨てる」から書いた）
    const split = [
      "クラス: Source",
      "  整数型の配列: data",
      "  整数型: pos ← 1",
      "  ○Source(整数型の配列: d)",
      "    data ← d",
      "  ○整数型: next()",
      "    if (pos > dataの要素数)",
      "      return −1",
      "    endif",
      "    pos ← pos + 1",
      "    return data[pos − 1]",
      "",
      "クラス: Filter",
      "  Source: src",
      "  整数型: m",
      "  ○Filter(Source: s, 整数型: k)",
      "    src ← s",
      "    m ← k",
      "  ○整数型: next()",
      "    整数型: v ← src.next()",
      "    while ((v ≠ −1) and (v mod m ≠ 0))",
      "      v ← src.next()",
      "    endwhile",
      "    return v",
      "",
      "○main()",
      "  Source: s ← Source({2, 3, 5, 4, 9})",
      "  Filter: f2 ← Filter(s, 2)",
      "  Filter: f3 ← Filter(s, 3)",
      "  f2.next() の戻り値を出力する",
      "  f3.next() の戻り値を出力する",
      "  f2.next() の戻り値を出力する",
      "  f3.next() の戻り値を出力する",
    ].join("\n");
    // 2つの Filter が同じ Source を共有するので、片方が捨てた値（5）は、もう片方には渡らない
    expect(runOk(split, { entry: { name: "main", args: [] } }).output).toEqual(["2", "3", "4", "9"]);
  });
});

/*
  ここから下は、コードレビューで見つかった問題を直したことを確かめるテストです。

  「ブラウザを固まらせる入力」のテストでは、直す前なら何秒〜何分も止まらなかった（またはメモリが足りなくなった）
  プログラムが、短い時間で kind: "limit" のエラーで止まることを確かめます。
  時間は、テストを動かす機械の速さで変わるので、余裕をもって「3 秒以内」で確かめます。
*/

/** プログラムを実行して、かかった時間（ミリ秒）と結果を返す */
function timedRun(source: string, options?: RunOptions) {
  const start = Date.now();
  const result = runPseudo(source, options);
  return { result, ms: Date.now() - start };
}

describe("ブラウザを固まらせる入力は、上限で止める", () => {
  it("{n個の 値} の値が大きな配列でも、入れ子の中まで合わせた要素の合計で止める", () => {
    // 直す前：100 万 × 100 万 = 1 兆回のコピーを始めてしまい、止まらなかった
    const { result, ms } = timedRun(["整数型の配列: a ← {1000000個の 0}", "整数型の二次元配列: b ← {1000000個の a}"].join("\n"));
    expect(ms).toBeLessThan(3000);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatchObject({ kind: "limit", line: 2 });
    expect(result.error.message).toContain("入れ子の中まで");
    // 「〜行〜列の」の値が配列のときも同じ
    const fill2 = runError("整数型の配列: a ← {1000個の 0}\n整数型の二次元配列: b ← {1000行1000列の a}");
    expect(fill2).toMatchObject({ kind: "limit", line: 2 });
  });

  it("上限の中なら、配列を値にした {n個の 値} も、1000 行 × 1000 列の二次元配列も、これまでどおり作れる", () => {
    const result = runOk(
      ["整数型の配列: row ← {3個の 0}", "整数型の二次元配列: m ← {2個の row}", "m[1][2] ← 5", "m を出力する", "整数型の二次元配列: big ← {1000行1000列の 0}", "big の行数 を出力する"].join("\n"),
    );
    expect(result.output).toEqual(["{{0, 5, 0}, {0, 0, 0}}", "1000"]);
  });

  it("文字列を「s ← s + s」で倍々にしても、長さの上限（10万文字）で止める", () => {
    // 直す前：40 回で RangeError になり、「入れ子が深くなりすぎた」という、内容と違う文が出ていた
    const source = ['文字列型: s ← "a"', "整数型: i", "for (i を 1 から 40 まで 1 ずつ増やす)", "  s ← s + s", "endfor"].join("\n");
    const { result, ms } = timedRun(source);
    expect(ms).toBeLessThan(3000);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatchObject({ kind: "limit", line: 4 });
    expect(result.error.message).toContain("文字列");
    expect(result.error.message).not.toContain("入れ子");
  });

  it("トレースでは、長い配列・文字列を途中で省く（大きな配列を何百回記録しても速い）", () => {
    // 直す前：要素 10 万の配列を 300 回記録するだけで 2.5 秒かかり、1 行に 30 万文字が入っていた
    const source = ["整数型の配列: a ← {100000個の 0}", "整数型: i", "for (i を 1 から 300 まで 1 ずつ増やす)", "  a[1] ← i", "endfor"].join("\n");
    const { result, ms } = timedRun(source);
    expect(ms).toBeLessThan(3000);
    expect(result.ok).toBe(true);
    const last = result.trace[result.trace.length - 1].vars.a;
    expect(last).toMatch(/^\{300, 0, 0, .*…（全部で100000個）\}$/);
    expect(last.length).toBeLessThan(200);

    // 文字列は 200 文字まで
    const text = runOk('文字列型: s ← "a"\n整数型: i\nfor (i を 1 から 10 まで 1 ずつ増やす)\n  s ← s + s\nendfor');
    const shown = text.trace[text.trace.length - 1].vars.s;
    expect(shown).toContain("…（全部で1024文字）");
    expect(shown.length).toBeLessThan(250);
  });

  it("エラーの文や出力でも、長い配列は途中を省く（1 つの値の文字列は数百文字まで）", () => {
    const error = runError("整数型の配列: a ← {100000個の 7}\n整数型: x ← a + 1");
    expect(error.message.length).toBeLessThan(400);
    expect(error.message).toContain("…（全部で100000個）");
    const output = runOk("整数型の配列: a ← {25個の 1}\na を出力する").output[0];
    expect(output).toBe(`{${Array(20).fill("1").join(", ")}, …（全部で25個）}`);
    // 二次元配列のように、入れ子で数が増えても、全体の長さを抑える
    expect(runOk("整数型の二次元配列: m ← {20行20列の 123456}\nm を出力する").output[0].length).toBeLessThan(700);
  });

  it("出力の合計が上限（100万文字）を超えたら止める", () => {
    const source = [
      '文字列型: s ← "a"',
      "整数型: i",
      "for (i を 1 から 16 まで 1 ずつ増やす)",
      "  s ← s + s",
      "endfor",
      "while (true)",
      "  s を出力する",
      "endwhile",
    ].join("\n");
    const { result, ms } = timedRun(source);
    expect(ms).toBeLessThan(3000);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatchObject({ kind: "limit", line: 7 });
  });

  it("大きな配列を何度も作る・先頭を削除し続ける処理は、手間の合計の上限で止める", () => {
    // 1 文の手間が大きいので、文の数の上限（maxSteps）には届かないまま、ブラウザが固まっていた
    const fills = timedRun(["整数型の配列: b", "while (true)", "  b ← {1000000個の 0}", "endwhile"].join("\n"));
    expect(fills.ms).toBeLessThan(3000);
    expect(fills.result.ok).toBe(false);
    if (!fills.result.ok) expect(fills.result.error).toMatchObject({ kind: "limit", line: 3 });

    const shifts = timedRun(
      ["整数型の配列: a ← {1000000個の 0}", "while (a の要素数 > 0)", "  a の先頭の要素を削除する", "endwhile"].join("\n"),
      { maxTraceSteps: 10 },
    );
    expect(shifts.ms).toBeLessThan(3000);
    expect(shifts.result.ok).toBe(false);
    if (!shifts.result.ok) {
      expect(shifts.result.error).toMatchObject({ kind: "limit", line: 3 });
      expect(shifts.result.error.message).toContain("大きな配列");
    }
  });

  it("同じ型の変数への配列の代入は、要素を確かめ直さないので、大きな配列でも速い", () => {
    // 直す前：「b ← a」のたびに 100 万個の要素の型を確かめていて、200 回で数秒かかっていた
    const source = [
      "整数型の配列: a ← {1000000個の 0}",
      "整数型の配列: b",
      "整数型: i",
      "for (i を 1 から 2000 まで 1 ずつ増やす)",
      "  b ← a",
      "  f(a)",
      "endfor",
      "b の要素数 を出力する",
      "○f(整数型の配列: x)",
      "  return",
    ].join("\n");
    const { result, ms } = timedRun(source, { maxTraceSteps: 10 });
    expect(ms).toBeLessThan(3000);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.output).toEqual(["1000000"]);
  });

  it("長い文字列を何度も比べたり、1 文字ずつに分けたりする処理も、手間に数える", () => {
    const source = [
      '文字列型: s ← "a"',
      '文字列型: t ← "a"',
      "整数型: i",
      "for (i を 1 から 16 まで 1 ずつ増やす)",
      "  s ← s + s",
      "  t ← t + t",
      "endfor",
      "while (s = t)",
      "  i ← i + 1",
      "endwhile",
    ].join("\n");
    const { result, ms } = timedRun(source, { maxTraceSteps: 10 });
    expect(ms).toBeLessThan(3000);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatchObject({ kind: "limit", line: 8 });

    // 同じ文字列を 1 文字目から順に読むのは、前に分けた結果を使い回すので、手間がふえない
    const chars = runOk(
      ['文字列型: s ← "ab"', "整数型: i, n ← 0", "for (i を 1 から 14 まで 1 ずつ増やす)", "  s ← s + s", "endfor",
        "for (i を 1 から s の文字数 まで 1 ずつ増やす)", '  if (s の i 文字目の文字 = "b")', "    n ← n + 1", "  endif", "endfor", "n を出力する"].join("\n"),
      { maxTraceSteps: 10, maxSteps: 1000000 },
    );
    expect(chars.output).toEqual(["16384"]);
  });
});

describe("名前の安全（プロトタイプ汚染を起こさない）", () => {
  it("プログラムの中のクラスで、メンバ変数・メソッドの名前に __proto__ は使えない（文法の誤り）", () => {
    // 直す前：fields["__proto__"] への代入でプロトタイプが書き換わり、「思いがけない問題」になっていた
    const error = runError(["クラス: A", "  整数型: __proto__", "A: p ← A()", "p.__proto__ を出力する"].join("\n"));
    expect(error).toMatchObject({ kind: "syntax", line: 2 });
    const method = runError(["クラス: A", "  整数型: v", "  ○__proto__()", "    return"].join("\n"));
    expect(method.kind).toBe("syntax");
  });

  it("constructor・toString のような名前のメンバ変数も、ふつうのメンバ変数として読み書きでき、トレースにも出る", () => {
    const source = [
      "クラス: A",
      "  整数型: constructor ← 1",
      "  整数型: toString ← 2",
      "  ○set()",
      "    constructor ← 10",
      "A: p ← A()",
      "p.set()",
      "p.toString ← 3",
      "p.constructor を出力する",
      "p を出力する",
    ].join("\n");
    const result = runOk(source);
    expect(result.output).toEqual(["10", "A{constructor: 10, toString: 3}"]);
    // メソッドの中の行（5 行目）のトレースに、メンバ変数が出ている
    expect(result.trace.find((step) => step.line === 5)?.vars).toMatchObject({ constructor: "10", toString: "2" });
  });

  it("インスタンスのメンバ変数の入れ物は、プロトタイプを持たない", () => {
    const result = runOk("クラス: A\n  整数型: v ← 1\n○A: make()\n  return A()", { entry: { name: "make", args: [] } });
    const value = result.returnValue as { fields: object };
    expect(Object.getPrototypeOf(value.fields)).toBeNull();
  });

  it("constructor・__proto__ という名前の変数も、トレース表に出る", () => {
    // 直す前：「name in vars」が引き継いだ名前に true を返し、constructor の列が出なかった
    const globals = runOk("大域: 整数型: constructor ← 3\n整数型: x ← 1");
    expect(globals.trace[1].vars).toEqual({ x: "1", constructor: "3" });
    const local = runOk("整数型: __proto__ ← 3\n__proto__ ← 4");
    expect(local.trace[1].vars.__proto__).toBe("4");
    expect(Object.keys(local.trace[1].vars)).toEqual(["__proto__"]);
    // 自分で入れていない名前を読んでも、引き継いだ関数が返ってこない（画面が関数を表示しようとしない）
    expect(globals.trace[1].vars.toString).toBeUndefined();
  });
});

describe("実数の計算の誤差", () => {
  it("for を 0.1 ずつ増やしても、終わりの値（0.3）まで実行する", () => {
    // 直す前：0.1 + 0.1 + 0.1 = 0.30000000000000004 > 0.3 となり、3 回で終わっていた
    const result = runOk("実数型: x\nfor (x を 0 から 0.3 まで 0.1 ずつ増やす)\n  x を出力する\nendfor");
    expect(result.output).toEqual(["0", "0.1", "0.2", "0.3"]);
  });

  it("0.1 + 0.2 = 0.3 は true。0.3 ÷ 0.1 の商は 3", () => {
    const result = runOk("(0.1 + 0.2 = 0.3) を出力する\n0.3 ÷ 0.1 の商 を出力する\n7 ÷ 2 の商 を出力する\n1 ÷ 3 を出力する");
    expect(result.output).toEqual(["true", "3", "3", "0.3333333333"]);
  });
});

describe("配列の型の決まりを、すり抜けられない", () => {
  it("同じ配列を指す別の型の変数から、型に合わない値を追加できない", () => {
    // 直す前：整数型の配列 a に "x" が入り、a[1] + 1 が "x1"（文字列の連結）になっていた
    const source = ["整数型の配列: a ← {}", "文字列型の配列: b ← a", 'b の末尾に "x" を追加する', "a[1] + 1 を出力する"].join("\n");
    const error = runError(source);
    expect(error).toMatchObject({ kind: "runtime", line: 3 });
    expect(error.message).toContain("整数型の配列の変数とも同じ配列");
  });

  it("二次元配列の行を取り出した変数からも、型に合わない値を入れられない", () => {
    const source = ["整数型の二次元配列: m ← {{1, 2}}", "実数型の配列: r ← m[1]", "r[1] ← 2.5"].join("\n");
    expect(runError(source)).toMatchObject({ kind: "runtime", line: 3 });
    // 型に合う値なら、これまでどおり入れられる（同じ配列なので m からも見える）
    expect(runOk(["整数型の二次元配列: m ← {{1, 2}}", "実数型の配列: r ← m[1]", "r[1] ← 5", "m[1, 1] を出力する"].join("\n")).output).toEqual(["5"]);
  });

  it("関数の戻り値に要素番号を付けたもの（g()[1]）には、代入できない（文法の誤り）", () => {
    const source = ["○整数型の配列: g()", "  return {1, 2}", 'g()[1] ← "z"'].join("\n");
    expect(runError(source)).toMatchObject({ kind: "syntax", line: 3 });
  });
});

describe("実行する前に見つかる誤りは、kind が syntax", () => {
  it("式の入れ子が深すぎて読めないとき", () => {
    const error = runError(`整数型: x ← ${"(".repeat(5000)}1${")".repeat(5000)}`);
    expect(error.kind).toBe("syntax");
    expect(error.message).toContain("入れ子");
  });

  it("プログラムの中のクラスと手続に、同じ名前を付けたとき", () => {
    // 直す前：実行の準備のときに kind: "runtime" で見つかり、画面が「実行した」と数えていた
    const error = runError(["クラス: A", "  整数型: v", "○A()", "  return"].join("\n"));
    expect(error).toMatchObject({ kind: "syntax", line: 1 });
  });

  it("設定で渡したクラスの定義に誤りがあるとき", () => {
    const error = runError("整数型: x ← 1", { classes: [{ name: "1bad", fields: [] }] });
    expect(error.kind).toBe("syntax");
    expect(error.message).toContain("設定で渡したクラスの定義");
  });
});

/*
  トレースのくわしい情報（traceDetail）。
  /playground のトレース表で「どの手続の何段目か」を見せるために、選んだときだけ proc・depth・outputCount を足します。
  選ばないときに形が変わらないこと（既存の呼び出し側をこわさないこと）も、ここで確かめます。
*/
describe("トレースのくわしい情報（traceDetail）", () => {
  // 階乗を再帰で求める関数（このテストのために書いたもの）
  const FACTORIAL = [
    "○整数型: f(整数型: n)",
    "  if (n ≦ 1)",
    "    return 1",
    "  endif",
    "  return n × f(n − 1)",
    "整数型: r ← f(3)",
    "r を出力する",
  ].join("\n");

  it("traceDetail を渡さないときは、各行のキーが line と vars だけ（今までと同じ形）", () => {
    const result = runOk(FACTORIAL);
    expect(result.trace.length).toBeGreaterThan(0);
    for (const step of result.trace) expect(Object.keys(step)).toEqual(["line", "vars"]);
    // false を明示したときも同じ
    for (const step of runOk(FACTORIAL, { traceDetail: false }).trace) expect(Object.keys(step)).toEqual(["line", "vars"]);
  });

  it("再帰の f(3)：f の中は proc が f で、depth が 1・2・3 と深くなる。主プログラムは proc が null・depth が 0", () => {
    const result = runOk(FACTORIAL, { traceDetail: true });
    const inF = result.trace.filter((step) => step.proc === "f");
    // 呼出しの順に、深さが 1 → 2 → 3 と増えていく（n が 3 → 2 → 1）
    const firstSeen = [...new Set(inF.map((step) => step.depth))];
    expect(firstSeen).toEqual([1, 2, 3]);
    expect(inF.find((step) => step.depth === 1)?.vars.n).toBe("3");
    expect(inF.find((step) => step.depth === 3)?.vars.n).toBe("1");
    const main = result.trace.filter((step) => step.line >= 6);
    expect(main.map((step) => step.line)).toEqual([6, 7]);
    for (const step of main) expect(step).toMatchObject({ proc: null, depth: 0 });
  });

  it("同じ名前の変数 i を持つ手続 f と主プログラムで、proc が分かれる", () => {
    const source = [
      "○g()",
      "  整数型: i ← 10",
      "  i を出力する",
      "整数型: i ← 1",
      "g()",
      "i を出力する",
    ].join("\n");
    const result = runOk(source, { traceDetail: true });
    expect(result.trace.map((step) => [step.line, step.proc, step.vars.i])).toEqual([
      [4, null, "1"],
      [2, "g", "10"],
      [3, "g", "10"],
      [5, null, "1"],
      [6, null, "1"],
    ]);
  });

  it("outputCount は、「〜を出力する」の行のあとで 1 増える", () => {
    const source = ["整数型: x ← 1", "x を出力する", "x ← 2", "x を出力する"].join("\n");
    const result = runOk(source, { traceDetail: true });
    expect(result.trace.map((step) => step.outputCount)).toEqual([0, 1, 1, 2]);
  });

  it("call は呼出しの通し番号：主プログラムは 0、同じ手続を同じ深さで続けて呼んでも、呼出しごとに別の番号", () => {
    const source = ["○p(整数型: n)", "  n を出力する", "p(1)", "p(2)"].join("\n");
    const result = runOk(source, { traceDetail: true });
    expect(result.trace.map((step) => [step.line, step.proc, step.depth, step.call])).toEqual([
      [2, "p", 1, 1],
      [3, null, 0, 0],
      [2, "p", 1, 2],
      [4, null, 0, 0],
    ]);
  });

  it("クラスのメソッドの中は、proc が「クラス名.メソッド名」", () => {
    const source = ["クラス: Counter", "  整数型: value ← 0", "  ○add(整数型: n)", "    value ← value + n", "", "Counter: c ← Counter()", "c.add(3)"].join("\n");
    const result = runOk(source, { traceDetail: true });
    expect(result.trace.map((step) => [step.line, step.proc, step.depth])).toEqual([
      [6, null, 0],
      [4, "Counter.add", 1],
      [7, null, 0],
    ]);
  });
});

describe("問題で使われる日本語の文（入れ替える・先頭に追加する・÷ の余り。2026-11-21 に追加）", () => {
  it("配列の2つの要素を入れ替える", () => {
    const source = ["整数型の配列: a ← {1, 2}", "a[1] と a[2] の値を入れ替える", "a を出力する"].join("\n");
    expect(runOk(source).output).toEqual(["{2, 1}"]);
  });

  it("変数どうしを入れ替える（「の値」は省いてもよい）。トレースには入れ替えたあとの値が残る", () => {
    const source = ["整数型: x ← 1, y ← 2", "x と y を入れ替える", "x と y をこの順に出力する"].join("\n");
    const result = runOk(source);
    expect(result.output).toEqual(["2", "1"]);
    expect(result.trace.find((step) => step.line === 2)?.vars).toMatchObject({ x: "2", y: "1" });
  });

  it("メンバ変数どうしを入れ替える", () => {
    const source = [
      "クラス: Pair",
      "  整数型: first ← 1",
      "  整数型: second ← 2",
      "",
      "Pair: p ← Pair()",
      "p.first と p.second の値を入れ替える",
      "p.first と p.second をこの順に出力する",
    ].join("\n");
    expect(runOk(source).output).toEqual(["2", "1"]);
  });

  it("片方が他方の要素番号に使われていても、入れ替える前の場所どうしを入れ替える（i と a[i]）", () => {
    // i（1）と a[1]（3）を入れ替える。i を先に書き換えてから a[i] の場所を求めると、a[3] に書いてしまう
    const swapFirst = ["整数型の配列: a ← {3, 1, 2}", "整数型: i ← 1", "i と a[i] の値を入れ替える", "a と i をこの順に出力する"];
    expect(runOk(swapFirst.join("\n")).output).toEqual(["{1, 1, 2}", "3"]);
    const swapSecond = ["整数型の配列: a ← {3, 1, 2}", "整数型: i ← 1", "a[i] と i の値を入れ替える", "a と i をこの順に出力する"];
    expect(runOk(swapSecond.join("\n")).output).toEqual(["{1, 1, 2}", "3"]);
  });

  it("要素番号の中の関数は、1回だけ呼ばれる", () => {
    const source = [
      "○整数型: pick()",
      '  "呼んだ" を出力する',
      "  return 1",
      "",
      "整数型の配列: a ← {1, 2}",
      "a[pick()] と a[2] の値を入れ替える",
      "a を出力する",
    ].join("\n");
    expect(runOk(source).output).toEqual(["呼んだ", "{2, 1}"]);
  });

  it("型が違う変数どうしは入れ替えられない（← と同じ型の確かめ）", () => {
    const error = runError(["整数型: x ← 1", '文字列型: s ← "a"', "x と s を入れ替える"].join("\n"));
    expect(error.kind).toBe("runtime");
    expect(error.line).toBe(3);
  });

  it("配列の先頭に追加する（もとの要素は後ろにずれる）", () => {
    const source = ["整数型の配列: q ← {2, 3}", "qの先頭に 1 を追加する", "q を出力する"].join("\n");
    expect(runOk(source).output).toEqual(["{1, 2, 3}"]);
  });

  it("「の値を追加する」の形も同じ", () => {
    const source = ["整数型の配列: q ← {2, 3}", "整数型: v ← 1", "q の先頭に v の値を追加する", "q を出力する"].join(
      "\n",
    );
    expect(runOk(source).output).toEqual(["{1, 2, 3}"]);
  });

  it("配列でないものの先頭には追加できない", () => {
    const error = runError(["整数型: n ← 5", "n の先頭に 1 を追加する"].join("\n"));
    expect(error.kind).toBe("runtime");
    expect(error.line).toBe(2);
    expect(error.message).toContain("先頭に追加する先");
  });

  it("型の合わない値は先頭に追加できない", () => {
    const error = runError(['整数型の配列: q ← {2}', 'q の先頭に "a" を追加する'].join("\n"));
    expect(error.kind).toBe("runtime");
    expect(error.line).toBe(2);
  });

  it("「a ÷ b の余り」は mod と同じ（負の数では符号が a と同じになる）", () => {
    const source = ["7 ÷ 2 の余り を出力する", "−7 ÷ 2 の余り を出力する", "−7 mod 2 を出力する"].join("\n");
    expect(runOk(source).output).toEqual(["1", "-1", "-1"]);
  });

  it("「a ÷ b の余り + 1」は、余りを先に計算する", () => {
    const source = ["整数型: a ← 10, b ← 4", "a ÷ b の余り + 1 を出力する"].join("\n");
    expect(runOk(source).output).toEqual(["3"]);
  });

  it("0 で割った余りはエラー", () => {
    const error = runError("整数型: b ← 0\n7 ÷ b の余り を出力する");
    expect(error.kind).toBe("runtime");
    expect(error.message).toContain("0 で割った余り");
  });
});

describe("クラスの継承（クラス: 子（親 を継承）。2026-12-13 に追加）", () => {
  /*
    どのテストでも使う、動物のクラス（1〜20 行目。21 行目は空行なので、テストごとの文は 22 行目から始まる）。
      Animal … 親クラス。name と、コンストラクタ、voice()（鳴き声）、show()（名前と鳴き声を出力）
      Dog    … Animal を継承。tricks を足し、コンストラクタで super(n) を呼び、voice() を上書き
      Cat    … Animal を継承（半角のかっこと「継承する」で書いた形）。コンストラクタは書かず、voice() だけ上書き
  */
  const ZOO = [
    "クラス: Animal", // 1
    "  文字列型: name", // 2
    "  ○Animal(文字列型: n)", // 3
    "    name ← n", // 4
    "  ○文字列型: voice()", // 5
    '    return "？"', // 6
    "  ○show()", // 7
    '    name + "：" + voice() を出力する', // 8
    "", // 9
    "クラス: Dog（Animal を継承）", // 10
    "  整数型: tricks ← 0", // 11
    "  ○Dog(文字列型: n, 整数型: t)", // 12
    "    super(n)", // 13
    "    tricks ← t", // 14
    "  ○文字列型: voice()", // 15
    '    return "ワン"', // 16
    "", // 17
    "クラス: Cat(Animal を継承する)", // 18
    "  ○文字列型: voice()", // 19
    '    return "ニャー"', // 20
    "", // 21
    "",
  ].join("\n");

  it("親のメンバ変数とメソッドを引き継ぐ。インスタンスには、親のメンバ変数（先）と子のメンバ変数（後）が並ぶ", () => {
    const source = `${ZOO}Dog: d ← Dog("ポチ", 3)\nd.show()\nd.name を出力する\nd.tricks を出力する\nd を出力する`;
    // show は Animal に書かれたメソッド。その中の voice() は、Dog で上書きしたものが動く
    expect(runOk(source).output).toEqual(["ポチ：ワン", "ポチ", "3", 'Dog{name: "ポチ", tricks: 3}']);
  });

  it("子クラスにコンストラクタがなければ、親のコンストラクタをそのまま使う", () => {
    expect(runOk(`${ZOO}Cat: c ← Cat("タマ")\nc.show()`).output).toEqual(["タマ：ニャー"]);
  });

  it("引き継いだコンストラクタの引数の数が合わなければ、呼び出した行のエラー", () => {
    const error = runError(`${ZOO}Cat: c ← Cat("タマ", 1)`);
    expect(error).toMatchObject({ kind: "runtime", line: 22 });
    expect(error.message).toContain("引数は 1 個ですが、2 個で呼び出しています");
  });

  it("多態：親クラスの型の配列に子のインスタンスを入れて呼ぶと、それぞれのクラスのメソッドが動く", () => {
    const source = [
      `${ZOO}Animalの配列: zoo ← {Dog("ポチ", 1), Cat("タマ"), Animal("ナゾ")}`,
      "整数型: i",
      "for (i を 1 から zooの要素数 まで 1 ずつ増やす)",
      "  zoo[i].show()",
      "endfor",
    ].join("\n");
    expect(runOk(source).output).toEqual(["ポチ：ワン", "タマ：ニャー", "ナゾ：？"]);
  });

  it("親クラスの型の引数・変数に、子のインスタンスを渡せる", () => {
    const source = `${ZOO}○talk(Animal: a)\n  a.voice() を出力する\n\nAnimal: x ← Cat("タマ")\ntalk(x)\ntalk(Dog("ポチ", 0))`;
    expect(runOk(source).output).toEqual(["ニャー", "ワン"]);
  });

  it("子クラスの型の変数には、親のインスタンスも、きょうだいのクラスのインスタンスも入れられない", () => {
    const parent = runError(`${ZOO}Dog: d ← Animal("ナゾ")`);
    expect(parent).toMatchObject({ kind: "runtime", line: 22 });
    expect(parent.message).toContain("クラス Dog の変数です");
    expect(runError(`${ZOO}Dog: d ← Cat("タマ")`).message).toContain("クラス Dog の変数です");
  });

  it("親クラスの型の配列を通しても、もとの配列の型（Dog の配列）に合わないインスタンスは追加できない", () => {
    const source = `${ZOO}Dogの配列: dogs ← {Dog("ポチ", 1)}\nAnimalの配列: all ← dogs\nallの末尾 に Cat("タマ") を追加する`;
    const error = runError(source);
    expect(error).toMatchObject({ kind: "runtime", line: 24 });
    expect(error.message).toContain("同じ配列を指している");
  });

  it("super.名前(…) は、上書きする前の、親クラスのメソッドを呼ぶ（戻り値も使える）", () => {
    const source = [
      `${ZOO}クラス: Puppy（Dog を継承）`,
      "  ○文字列型: voice()",
      '    return super.voice() + "！"',
      "",
      'Puppy: p ← Puppy("コロ", 0)',
      "p.show()",
    ].join("\n");
    // Puppy にコンストラクタはないので、Dog のコンストラクタ（その中の super(n) で Animal のコンストラクタ）が動く
    expect(runOk(source).output).toEqual(["コロ：ワン！"]);
  });

  it("3段の継承：途中のクラスに書いた super は、インスタンスが孫でも、そのクラスの親を指す（自分を呼び続けない）", () => {
    const source = [
      "クラス: Base",
      "  ○show()",
      '    "base" を出力する',
      "クラス: Mid（Base を継承）",
      "  ○show()",
      "    super.show()",
      '    "mid" を出力する',
      "クラス: Leaf（Mid を継承）",
      "",
      "Leaf: x ← Leaf()",
      "x.show()",
    ].join("\n");
    expect(runOk(source).output).toEqual(["base", "mid"]);
  });

  it("子クラスのコンストラクタで super(…) を呼ばなければ、親のコンストラクタは動かない（メンバ変数は最初の値のまま）", () => {
    const source = ["クラス: P", "  整数型: a ← 1", "  ○P()", "    a ← 10", "クラス: C（P を継承）", "  ○C()", "    a ← a + 1", "", "C: c ← C()", "c.a を出力する"].join("\n");
    expect(runOk(source).output).toEqual(["2"]);
  });

  it("トレースの proc は、メソッドが書かれているクラスの名前になる（引き継いだ show は Animal.show）", () => {
    const result = runOk(`${ZOO}Dog: d ← Dog("ポチ", 3)\nd.show()`, { traceDetail: true });
    expect(result.trace.map((step) => [step.line, step.proc, step.depth])).toEqual([
      [4, "Animal.Animal", 2], // super(n) で呼ばれた、親のコンストラクタ
      [13, "Dog.Dog", 1],
      [14, "Dog.Dog", 1],
      [22, null, 0],
      [16, "Dog.voice", 2], // Animal.show の中の voice() は、Dog のもの
      [8, "Animal.show", 1],
      [23, null, 0],
    ]);
  });

  it("画面側から渡すインスタンスにも、親から引き継いだメンバ変数を書ける", () => {
    const source = `${ZOO}○文字列型: who(Animal: a)\n  return a.name + a.voice()`;
    const dog: PseudoValue = { kind: "instance", className: "Dog", fields: { name: "ポチ", tricks: 2 } };
    expect(callOf(source, "who", [dog])).toBe("ポチワン");
  });

  it("親のない場所では、super は今までどおり、ふつうの名前（手続の名前）として使える", () => {
    const source = [
      "○整数型: super(整数型: x)",
      "  return x + 1",
      "",
      "クラス: Plain",
      "  ○整数型: twice(整数型: x)",
      "    return super(x) × 2",
      "",
      "Plain: p ← Plain()",
      "super(1) を出力する",
      "p.twice(1) を出力する",
    ].join("\n");
    expect(runOk(source).output).toEqual(["2", "4"]);
  });

  describe("誤り（実行する前に見つかるもの。kind は syntax で、1文も実行しない）", () => {
    it("親クラスが見つからない", () => {
      const result = runPseudo('"a" を出力する\nクラス: Dog（Animal を継承）\n  整数型: tricks');
      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error).toMatchObject({ kind: "syntax", line: 2 });
      expect(result.error.message).toContain("親クラス Animal が見つかりません");
      expect(result.output).toEqual([]);
      expect(result.steps).toBe(0);
    });

    it("継承が輪になっている（A が B を、B が A を継承）", () => {
      const error = runError("クラス: A（B を継承）\n  整数型: x\nクラス: B（A を継承）\n  整数型: y");
      expect(error.kind).toBe("syntax");
      expect(error.message).toContain("継承が輪になっています");
    });

    it("親から引き継いだメンバ変数を、子クラスでもう一度宣言した", () => {
      const error = runError(`${ZOO}クラス: Bird（Animal を継承）\n  文字列型: name`);
      expect(error).toMatchObject({ kind: "syntax", line: 23 });
      expect(error.message).toContain("親クラス Animal から引き継いでいます");
    });

    it("親のメンバ変数と同じ名前のメソッドを、子クラスに書いた", () => {
      const error = runError(`${ZOO}クラス: Bird（Animal を継承）\n  ○文字列型: name()\n    return "x"`);
      expect(error).toMatchObject({ kind: "syntax", line: 23 });
      expect(error.message).toContain("メンバ変数と、クラス Bird のメソッドの両方に使われています");
    });
  });

  describe("誤り（実行中に見つかるもの。行番号つき）", () => {
    it("コンストラクタでないメソッドの中で super(…) を呼んだ", () => {
      const error = runError(`${ZOO}クラス: Bird（Animal を継承）\n  ○rename(文字列型: n)\n    super(n)\n\nBird: b ← Bird("ピー")\nb.rename("ポー")`);
      expect(error).toMatchObject({ kind: "runtime", line: 24 });
      expect(error.message).toContain("コンストラクタ（○Bird(…)）の中でだけ使えます");
    });

    it("親クラスにないメソッドを super で呼んだ（あるメソッドの名前を並べて知らせる）", () => {
      const error = runError(`${ZOO}クラス: Bird（Animal を継承）\n  ○fly()\n    super.fly()\n\nBird: b ← Bird("ピー")\nb.fly()`);
      expect(error).toMatchObject({ kind: "runtime", line: 24 });
      expect(error.message).toContain("親クラス Animal に、メソッド fly はありません（あるのは voice、show）");
    });

    it("値を返さない super.show() を、式の中で使った", () => {
      const error = runError(`${ZOO}クラス: Bird（Animal を継承）\n  ○文字列型: twice()\n    return super.show()\n\nBird: b ← Bird("ピー")\nb.twice() を出力する`);
      expect(error).toMatchObject({ kind: "runtime", line: 24 });
      expect(error.message).toContain("値を返さないので、式の中では使えません");
    });

    it("メンバ変数の初期値の式には super を書けない", () => {
      const error = runError(`${ZOO}クラス: Bird（Animal を継承）\n  文字列型: cry ← super.voice()\n\nBird: b ← Bird("ピー")`);
      expect(error).toMatchObject({ kind: "runtime", line: 23 });
      expect(error.message).toContain("メソッド・コンストラクタの中でだけ使えます");
    });

    it("インスタンスのクラスにも親にもないメソッドは、引き継いだ分も含めた名前を並べて知らせる", () => {
      const error = runError(`${ZOO}Dog: d ← Dog("ポチ", 1)\nd.fly()`);
      expect(error).toMatchObject({ kind: "runtime", line: 23 });
      expect(error.message).toContain("クラス Dog に、メソッド fly はありません（あるのは voice、show）");
    });

    it("上書きしたメソッドが自分を呼び続けても、呼出しの深さの上限で止まる（kind が limit）", () => {
      const error = runError(`${ZOO}クラス: Echo（Animal を継承）\n  ○文字列型: voice()\n    return voice()\n\nEcho: e ← Echo("やまびこ")\ne.show()`);
      expect(error.kind).toBe("limit");
      expect(error.line).toBe(24);
    });
  });

  describe("設定（classes）で渡すクラスの継承（parent）", () => {
    /** 図形のクラス。Shape が親、Rect が子、Square が孫（どれも設定で渡す） */
    const SHAPES: PseudoClassDef[] = [
      {
        name: "Shape",
        fields: [{ name: "label", type: "文字列型" }],
        constructorParams: [{ name: "l", type: "文字列型", field: "label" }],
        methods: '○整数型: area()\n  return 0\n○show()\n  label + " " + str(area()) を出力する',
      },
      {
        name: "Rect",
        parent: "Shape",
        fields: [
          { name: "w", type: "整数型" },
          { name: "h", type: "整数型" },
        ],
        methods: "○Rect(文字列型: l, 整数型: a, 整数型: b)\n  super(l)\n  w ← a\n  h ← b\n○整数型: area()\n  return w × h",
      },
      { name: "Square", parent: "Rect", fields: [], methods: "○Square(文字列型: l, 整数型: a)\n  super(l, a, a)" },
    ];

    it("親・子・孫を設定で渡して、親の型の配列から呼ぶと、それぞれの area が動く", () => {
      const source = [
        'Shapeの配列: s ← {Shape("点"), Rect("長方形", 2, 3), Square("正方形", 4)}',
        "整数型: i",
        "for (i を 1 から sの要素数 まで 1 ずつ増やす)",
        "  s[i].show()",
        "endfor",
      ].join("\n");
      expect(runOk(source, { classes: SHAPES }).output).toEqual(["点 0", "長方形 6", "正方形 16"]);
    });

    it("設定で渡したクラスを、プログラムの中のクラスが継承できる", () => {
      const source = [
        "クラス: Circle（Shape を継承）",
        "  整数型: r",
        "  ○Circle(整数型: x)",
        '    super("円")',
        "    r ← x",
        "  ○整数型: area()",
        "    return 3 × r × r",
        "",
        "Circle: c ← Circle(2)",
        "c.show()",
      ].join("\n");
      expect(runOk(source, { classes: SHAPES }).output).toEqual(["円 12"]);
    });

    it("constructorParams の入れ先に、親から引き継いだメンバ変数を書ける", () => {
      const classes: PseudoClassDef[] = [
        ...SHAPES,
        { name: "Tag", parent: "Shape", fields: [], constructorParams: [{ name: "l", type: "文字列型", field: "label" }] },
      ];
      expect(runOk('Tag: t ← Tag("札")\nt.label を出力する', { classes }).output).toEqual(["札"]);
    });

    it("constructorParams の入れ先が、自分にも親にもなければ、設定の誤りとして知らせる", () => {
      const classes: PseudoClassDef[] = [
        ...SHAPES,
        { name: "Tag", parent: "Shape", fields: [], constructorParams: [{ name: "l", type: "文字列型", field: "nope" }] },
      ];
      const error = runError("1 を出力する", { classes });
      expect(error.kind).toBe("syntax");
      expect(error.message).toContain("このクラスにも親クラスにも、メンバ変数としてありません");
    });

    it("parent のクラスがなければ、実行する前のエラーになる", () => {
      const error = runError("1 を出力する", { classes: [{ name: "X", parent: "Nope", fields: [] }] });
      expect(error.kind).toBe("syntax");
      expect(error.message).toContain("クラス X の親クラス Nope が見つかりません");
    });

    it("parent がクラスの名前の形でなければ、設定の誤りとして知らせる", () => {
      const error = runError("1 を出力する", { classes: [{ name: "X", parent: "1a", fields: [] }] });
      expect(error.kind).toBe("syntax");
      expect(error.message).toContain("親クラス（parent）は、クラスの名前で書きます");
    });

    it("設定で渡した子クラスのメソッドの中のエラーは、呼び出した行のエラーになる", () => {
      const classes: PseudoClassDef[] = [...SHAPES, { name: "Bad", parent: "Shape", fields: [], methods: "○整数型: area()\n  return 1 ÷ 0 の商" }];
      const error = runError('Bad: b ← Bad("x")\nb.show()', { classes });
      expect(error).toMatchObject({ kind: "runtime", line: 2 });
      expect(error.message).toContain("0 で割ることはできません");
    });
  });
});

describe("「空白を出力する」「改行を出力する」（2026-12-13 に追加。alg-0252）", () => {
  it("「改行を出力する」があるプログラムは、改行するまで同じ行につなげて出力する", () => {
    const source = [
      "整数型: n ← 3",
      "整数型: i, j",
      "for (i を 1 から n まで 1 ずつ増やす)",
      "  for (j を 1 から n − i まで 1 ずつ増やす)",
      "    空白を出力する",
      "  endfor",
      "  for (j を 1 から i まで 1 ずつ増やす)",
      '    "*" を出力する',
      "  endfor",
      "  改行を出力する",
      "endfor",
    ].join("\n");
    // 最後が改行で終わっても、空の行は増えない
    expect(runOk(source).output).toEqual(["  *", " **", "***"]);
  });

  it("改行しないで終わった行も出力に入る。「a と b をこの順に」は同じ行につながり、空の行を出すこともできる", () => {
    const source = ['"x" を出力する', "改行を出力する", "改行を出力する", '"a" と "b" をこの順に出力する'].join("\n");
    expect(runOk(source).output).toEqual(["x", "", "ab"]);
  });

  it("途中で止まっても、そこまでの行は出力に入る", () => {
    const error = runPseudo(['"ab" を出力する', "空白を出力する", "整数型: z ← 1 ÷ 0", "改行を出力する"].join("\n"));
    expect(error.ok).toBe(false);
    expect(error.output).toEqual(["ab "]);
  });

  it("「改行を出力する」がないプログラムは、今までどおり「〜を出力する」1回で1行（空白も1行）", () => {
    expect(runOk(['"a" を出力する', "空白を出力する", '"b" を出力する'].join("\n")).output).toEqual(["a", " ", "b"]);
  });

  it("「空白」「改行」を値として使うと、文法の誤りになる", () => {
    expect(runError("整数型: x ← 空白").kind).toBe("syntax");
    expect(runError("改行 を 1 回出力する").kind).toBe("syntax");
  });
});

describe("問題プールで使われている書き方（2026-12-13 に追加）", () => {
  it("全角のかっこ（ ）は、半角のかっこと同じに働く", () => {
    expect(runOk("整数型: x ← （1 + 2） × 3\nif （x > 5）\n  x を出力する\nendif").output).toEqual(["9"]);
  });

  describe("クラスの名前に「型」を付けた宣言（Counter型、Counter型の配列）", () => {
    const COUNTER = "クラス: Counter\n  整数型: value ← 0\n\n";

    it("「Counter型」は「Counter」と同じ型として使える", () => {
      const source = `${COUNTER}Counter型の配列: cs ← {Counter(), Counter()}\nCounter型: c ← cs[2]\nc.value ← 5\ncs[2].value を出力する`;
      expect(runOk(source).output).toEqual(["5"]);
    });

    it("型に合わない値を入れたときのエラーには、書かれたままの型の名前（Counter型）が出る", () => {
      const error = runError(`${COUNTER}Counter型: c ← 1`);
      expect(error).toMatchObject({ kind: "runtime", line: 4 });
      expect(error.message).toContain("Counter型の変数 c に");
    });
  });

  describe("同じインスタンスを参照している", () => {
    const source = [
      "クラス: Seat",
      "  整数型: no",
      "",
      "Seat: a ← Seat()",
      "Seat: b ← a",
      "Seat: c ← Seat()",
      "(a と b が同じインスタンスを参照している) を出力する",
      "(a と c が同じインスタンスを参照している) を出力する",
      "(a と c が異なるインスタンスを参照している) を出力する",
    ].join("\n");

    it("同じインスタンスなら true、中身が同じでも別のインスタンスなら false", () => {
      expect(runOk(source).output).toEqual(["true", "false", "true"]);
    });
  });

  describe("累乗（a の n 乗）", () => {
    it("2 の 10 乗 は 1024。× より先に計算し、単項の − よりも先に計算する", () => {
      const source = ["2 の 10 乗 を出力する", "3 × 2 の 4 乗 を出力する", "整数型: p ← 29", "2 の (32 − p) 乗 を出力する", "−2 の 2 乗 を出力する"].join("\n");
      expect(runOk(source).output).toEqual(["1024", "48", "8", "-4"]);
    });

    it("指数が負の数なら実数になる（整数型の変数には入れられない）", () => {
      expect(runOk("実数型: r ← 2 の (0 − 1) 乗\nr を出力する").output).toEqual(["0.5"]);
      const error = runError("整数型: n ← 2 の (0 − 1) 乗");
      expect(error).toMatchObject({ kind: "runtime", line: 1 });
      expect(error.message).toContain("整数でない値 0.5 は入れられません");
    });

    it("0 の負の数乗は、行番号つきのエラー", () => {
      const error = runError("整数型: z ← 0\nz の (0 − 1) 乗 を出力する");
      expect(error).toMatchObject({ kind: "runtime", line: 2 });
      expect(error.message).toContain("計算できないか、大きすぎます");
    });

    it("数でないものの累乗は、行番号つきのエラー", () => {
      const error = runError('文字列型: s ← "a"\ns の 2 乗 を出力する');
      expect(error).toMatchObject({ kind: "runtime", line: 2 });
      expect(error.message).toContain("「の … 乗」の計算には数が必要");
    });

    it("繰返しの中で累乗を重ねても、止まる（結果が大きすぎればエラー、そうでなければ文の数の上限）", () => {
      const error = runError("実数型: x ← 10\nwhile (true)\n  x ← x の 10 乗\nendwhile");
      expect(error).toMatchObject({ kind: "runtime", line: 3 });
    });
  });

  describe("配列の全ての要素を出力する", () => {
    const head = "整数型の配列: tmp ← {10, 20}\n整数型: moves ← 3\n";

    it("要素を1つずつ出力してから、続く値を出力する", () => {
      expect(runOk(`${head}tmp の全ての要素と moves をこの順に出力する`).output).toEqual(["10", "20", "3"]);
    });

    it("「すべて」とひらがなで書いてもよい。コンマ区切りにもできる", () => {
      expect(runOk(`${head}tmp のすべての要素をこの順にコンマ区切りで出力する`).output).toEqual(["10,20"]);
    });

    it("空の配列なら、何も出力しない", () => {
      expect(runOk("整数型の配列: e ← {}\ne の全ての要素を出力する\n1 を出力する").output).toEqual(["1"]);
    });

    it("配列そのものを出力する書き方は、今までどおり1つにまとめて出力する", () => {
      expect(runOk(`${head}tmp を出力する`).output).toEqual(["{10, 20}"]);
    });

    it("配列でないものの「全ての要素」は、行番号つきのエラー", () => {
      const error = runError(`${head}moves の全ての要素を出力する`);
      expect(error).toMatchObject({ kind: "runtime", line: 3 });
      expect(error.message).toContain("配列ではありません");
    });
  });

  describe("文字列の末尾に連結した文字列", () => {
    it("r の後ろに、並べた値を順につなげた文字列になる（r そのものは、代入するまで変わらない）", () => {
      const source = [
        '文字列型: r ← "x", w ← "ab"',
        '文字列型: t ← r の末尾に w と "-" をこの順に連結した文字列',
        "r を出力する",
        "t を出力する",
        "r ← r の末尾に 1 と 2 を連結した文字列",
        "r を出力する",
      ].join("\n");
      // 数も、足し算にはならず、文字としてつながる
      expect(runOk(source).output).toEqual(["x", "xab-", "x12"]);
    });

    it("配列の末尾に追加する文は、今までどおり動く", () => {
      expect(runOk("整数型の配列: st ← {1}\nstの末尾 に 2 を追加する\nst を出力する").output).toEqual(["{1, 2}"]);
    });

    it("つなげる値が未定義なら、行番号つきのエラー", () => {
      const error = runError('文字列型: r ← "x", u\nr ← r の末尾に u を連結した文字列');
      expect(error).toMatchObject({ kind: "runtime", line: 2 });
      expect(error.message).toContain("未定義");
    });
  });

  describe("呼出しの戻り値のメンバ変数に代入する（q.peek().wait ← …）", () => {
    const BOX = [
      "クラス: Item", // 1
      "  整数型: wait ← 0", // 2
      "クラス: Box", // 3
      "  Item: top", // 4
      "  ○Box()", // 5
      "    top ← Item()", // 6
      "  ○Item: peek()", // 7
      "    return top", // 8
      "", // 9
      "Box: q ← Box()", // 10
      "",
    ].join("\n");

    it("戻り値のインスタンスのメンバ変数を書き換えると、同じインスタンスを指す q.top からも見える", () => {
      const source = `${BOX}q.peek().wait ← q.peek().wait + 1\nq.peek().wait ← q.peek().wait + 1\nq.top.wait を出力する`;
      expect(runOk(source).output).toEqual(["2"]);
    });

    it("型に合わない値は入れられない（どの呼出しのメンバ変数かが分かる文で知らせる）", () => {
      const error = runError(`${BOX}q.peek().wait ← "a"`);
      expect(error).toMatchObject({ kind: "runtime", line: 11 });
      expect(error.message).toContain("q.peek(…).wait に");
    });
  });

  describe("はじめから用意してある、文字列の関数（toInt・isDigit・substr）", () => {
    it("toInt は数字の文字列を整数に、isDigit は数字かどうかを、substr は i 文字目から k 文字を返す", () => {
      const source = ['toInt("7") + 1 を出力する', 'isDigit("7") を出力する', 'isDigit("a") を出力する', 'substr("abcde", 2, 3) を出力する', 'substr("abc", 4, 0) を出力する'].join("\n");
      expect(runOk(source).output).toEqual(["8", "true", "false", "bcd", ""]);
    });

    it("substr で文字列の外にはみ出すと、行番号つきのエラー", () => {
      const error = runError('文字列型: s ← "abc"\nsubstr(s, 3, 2) を出力する');
      expect(error).toMatchObject({ kind: "runtime", line: 2 });
      expect(error.message).toContain("3 文字の文字列の 3 文字目から 2 文字は取り出せません");
    });

    it("isDigit に文字でないものを渡すと、行番号つきのエラー", () => {
      const error = runError("isDigit(5) を出力する");
      expect(error).toMatchObject({ kind: "runtime", line: 1 });
      expect(error.message).toContain("isDigit には文字");
    });

    it("toInt に数字でない文字列を渡すと、行番号つきのエラー", () => {
      const error = runError('toInt("x") を出力する');
      expect(error).toMatchObject({ kind: "runtime", line: 1 });
      expect(error.message).toContain("toInt には数字だけの文字列");
    });

    it("同じ名前を ○ で宣言すれば、そちらが優先される（問題ごとに意味を決められる）", () => {
      const source = '○文字列型: substr(文字列型: s, 整数型: i, 整数型: k)\n  return "自分の"\n\nsubstr("abc", 1, 1) を出力する';
      expect(runOk(source).output).toEqual(["自分の"]);
    });
  });
});
