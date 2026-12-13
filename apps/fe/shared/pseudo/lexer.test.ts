/*
  shared/pseudo/lexer.ts（字句解析）の単体テスト。
  文字の並びが、正しい種類のトークン（単語）に分かれること、書き方の揺れ（全角・半角）が
  同じ記号にそろうこと、分けられない文字が文法の誤りとして行番号つきで返ることを確かめます。
*/

import { describe, expect, it } from "vitest";

import { PseudoFailure } from "./errors";
import { tokenize, type Token } from "./lexer";

/** トークンを「種類:中身」の文字列にして並べる（期待する結果を短く書くため）。newline と eof は種類だけ */
function summarize(tokens: Token[]): string[] {
  return tokens.map((t) => (t.kind === "newline" || t.kind === "eof" ? t.kind : `${t.kind}:${t.text}`));
}

/** tokenize が投げるエラーを受け止めて、中身を返す（投げなければテストを失敗させる） */
function errorOf(source: string) {
  try {
    tokenize(source);
  } catch (e) {
    if (e instanceof PseudoFailure) return e.detail;
    throw e;
  }
  throw new Error("エラーになるはずが、ならなかった");
}

describe("tokenize（単語に分ける）", () => {
  it("代入の文を、名前・記号・数に分ける", () => {
    expect(summarize(tokenize("cnt ← cnt + 1"))).toEqual([
      "ident:cnt",
      "sym:←",
      "ident:cnt",
      "sym:+",
      "num:1",
      "newline",
      "eof",
    ]);
  });

  it("宣言：型の名前は日本語の語句、「の配列」は「の」と「配列」に分かれる", () => {
    expect(summarize(tokenize("整数型の配列: data ← {1, 2}"))).toEqual([
      "jp:整数型",
      "jp:の",
      "jp:配列",
      "sym::",
      "ident:data",
      "sym:←",
      "sym:{",
      "num:1",
      "sym:,",
      "num:2",
      "sym:}",
      "newline",
      "eof",
    ]);
  });

  it("日本語の語句は、いちばん長く一致するものを選ぶ（文字列型 を 文字 と切らない）", () => {
    expect(summarize(tokenize("文字列型 文字型 文字数 文字目 文字"))).toEqual([
      "jp:文字列型",
      "jp:文字型",
      "jp:文字数",
      "jp:文字目",
      "jp:文字",
      "newline",
      "eof",
    ]);
    expect(summarize(tokenize("未定義の値 未定義でない 未定義")).slice(0, 3)).toEqual([
      "jp:未定義の値",
      "jp:未定義でない",
      "jp:未定義",
    ]);
  });

  it("名前と日本語の語句は、空白がなくても分かれる（dataの要素数）", () => {
    expect(summarize(tokenize("dataの要素数")).slice(0, 3)).toEqual(["ident:data", "jp:の", "jp:要素数"]);
  });

  it("英語の予約語は kw、それ以外の英字は名前（ident）になる", () => {
    expect(summarize(tokenize("if endif mod and or not true iff")).slice(0, 8)).toEqual([
      "kw:if",
      "kw:endif",
      "kw:mod",
      "kw:and",
      "kw:or",
      "kw:not",
      "kw:true",
      "ident:iff",
    ]);
  });

  it("書き方の揺れを、同じ記号にそろえる", () => {
    // 引き算：− （U+2212）、－（全角）、-（半角）
    expect(summarize(tokenize("a − b － c - d")).filter((t) => t.startsWith("sym"))).toEqual([
      "sym:-",
      "sym:-",
      "sym:-",
    ]);
    // 比較：全角と、キーボードで打てる2文字の形
    expect(summarize(tokenize("＝ = ≦ <= ≤ ≧ >= ≥ ≠ != ＜ ＞")).slice(0, 12)).toEqual([
      "sym:=",
      "sym:=",
      "sym:≦",
      "sym:≦",
      "sym:≦",
      "sym:≧",
      "sym:≧",
      "sym:≧",
      "sym:≠",
      "sym:≠",
      "sym:<",
      "sym:>",
    ]);
    // 掛け算・割り算・全角のコンマ
    expect(summarize(tokenize("× * ÷ / ，")).slice(0, 5)).toEqual(["sym:×", "sym:×", "sym:÷", "sym:÷", "sym:,"]);
  });

  it("数：整数と小数。メンバの「.」とは区別する", () => {
    expect(summarize(tokenize("10 2.5 p.x")).slice(0, 5)).toEqual(["num:10", "num:2.5", "ident:p", "sym:.", "ident:x"]);
  });

  it("文字列は、\" を除いた中身がトークンになる（中の日本語や記号はそのまま）", () => {
    expect(summarize(tokenize('"円盤" "+" ""')).slice(0, 3)).toEqual(["str:円盤", "str:+", "str:"]);
  });

  it("注釈（// と /* */）は読み飛ばす", () => {
    const source = "x ← 1 // 行末までの注釈\n/* 複数行の\n   注釈 */ y ← 2";
    expect(summarize(tokenize(source))).toEqual([
      "ident:x",
      "sym:←",
      "num:1",
      "newline",
      "ident:y",
      "sym:←",
      "num:2",
      "newline",
      "eof",
    ]);
  });

  it("行番号と桁（字下げ）を記録する。注釈の中の改行も行として数える", () => {
    const tokens = tokenize("a ← 1\n\n  b ← 2 /* 注釈\n */\nc ← 3");
    const b = tokens.find((t) => t.text === "b");
    const c = tokens.find((t) => t.text === "c");
    expect(b).toMatchObject({ line: 3, column: 3 });
    expect(c).toMatchObject({ line: 5, column: 1 });
  });

  it("空行が続いても、改行のトークンは1つ。先頭の空行は無視する", () => {
    expect(summarize(tokenize("\n\na\n\n\nb\n"))).toEqual(["ident:a", "newline", "ident:b", "newline", "eof"]);
  });

  it("かっこの中の改行は、文の終わりにしない（配列の初期値を2行に分けて書ける）", () => {
    const tokens = tokenize('文字列型の配列: cmd ← {"開ける",\n   "閉める"}\nx ← 1');
    expect(tokens.filter((t) => t.kind === "newline")).toHaveLength(2);
  });

  it("全角の空白とタブは、空白として読み飛ばす", () => {
    expect(summarize(tokenize("a　←\t1"))).toEqual(["ident:a", "sym:←", "num:1", "newline", "eof"]);
  });
});

describe("tokenize（分けられないとき）", () => {
  it("閉じていない文字列は、その行の文法の誤り", () => {
    const error = errorOf('x ← 1\ns ← "abc');
    expect(error.kind).toBe("syntax");
    expect(error.line).toBe(2);
    expect(error.message).toBe('2行目：文字列を閉じる「"」がありません');
  });

  it("閉じていない注釈は、注釈を始めた行の誤り", () => {
    const error = errorOf("x ← 1\n/* 閉じ忘れ\ny ← 2");
    expect(error).toMatchObject({ kind: "syntax", line: 2 });
    expect(error.message).toContain("*/");
  });

  it("表にない日本語（日本語の変数名など）は、その語を示して誤りにする", () => {
    const error = errorOf("整数型: 合計 ← 0");
    expect(error).toMatchObject({ kind: "syntax", line: 1, column: 6 });
    expect(error.message).toContain("「合計」");
  });

  it("「…」で省く書き方は、専用のメッセージで断る", () => {
    const error = errorOf("p[1]，…，p[n] を出力する");
    expect(error.kind).toBe("syntax");
    expect(error.message).toContain("省く書き方は実行できません");
  });
});

describe("書き方を広げた分（2026-12-13 に追加）", () => {
  it("全角のかっこ（ ）は、半角のかっこ ( ) と同じ記号になる", () => {
    expect(summarize(tokenize("if （x > 0）"))).toEqual(["kw:if", "sym:(", "ident:x", "sym:>", "num:0", "sym:)", "newline", "eof"]);
  });

  it("全角のかっこの中の改行も、文の終わりにしない（半角と同じ扱い）", () => {
    expect(summarize(tokenize("f（1,\n2）")).filter((t) => t === "newline")).toHaveLength(1);
  });

  it("クラスの継承の行：クラス: Dog（Animal を継承）", () => {
    expect(summarize(tokenize("クラス: Dog（Animal を継承）"))).toEqual([
      "jp:クラス",
      "sym::",
      "ident:Dog",
      "sym:(",
      "ident:Animal",
      "jp:を",
      "jp:継承",
      "sym:)",
      "newline",
      "eof",
    ]);
  });

  it("「文字列型」「文字列」「文字」は、いちばん長く一致するものを選ぶ（足した語で、今までの語が切れない）", () => {
    expect(summarize(tokenize("文字列型: s"))[0]).toBe("jp:文字列型");
    expect(summarize(tokenize("連結した文字列"))).toEqual(["jp:連結した", "jp:文字列", "newline", "eof"]);
    expect(summarize(tokenize("s の 1 文字目の文字"))).toContain("jp:文字");
  });

  it("クラスの名前のあとの「型」は、別のトークンになる（Visitor型の配列）", () => {
    expect(summarize(tokenize("Visitor型の配列: r"))).toEqual([
      "ident:Visitor",
      "jp:型",
      "jp:の",
      "jp:配列",
      "sym::",
      "ident:r",
      "newline",
      "eof",
    ]);
  });
});
