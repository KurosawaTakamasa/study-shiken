/*
  ================================================================
  擬似言語 → Python の翻訳：入口
  ================================================================
  基本情報技術者試験 科目B の擬似言語のプログラムを、Python に訳します。
  画面側が使うのは、このファイルの translatePseudo だけです。
  逆向きの翻訳（Python → 擬似言語）は shared/py2pseudo/ にあります。

  ■ 処理の流れ
      擬似言語の文字列
        → 字句解析・構文解析（shared/pseudo/ の tokenize・parseProgram）
                                 … 実行エンジンと同じ読み方で、木（AST）に組み立てる。
                                    文法の誤りは、ここで行番号つきのエラーになる
        → 書き出し（emitter.ts） … 木をたどって、Python の文字列にする。
                                    結果を同じにするための補助の関数（prelude.ts）を、必要なら先頭に置く

    実行エンジンの入口（shared/pseudo/index.ts）の parsePseudo は、手続・関数の一覧だけを返し、木そのものは
    返しません。そこで、その中で使われている tokenize と parseProgram を、ここから直接呼んでいます。

  ■ 約束
    ・例外を外に投げません（shared/pseudo/index.ts と同じ約束）。訳せないときは ok: false と errors を返します。
    ・ブラウザの中だけで動きます。DOM や Node.js だけの機能、サーバーへの送信、AI は使いません。
      利用者が書いたプログラムは、サーバーに送りません。
    ・eval や new Function は使いません。文字列を読んで、別の文字列を作るだけです。
      訳した Python も、このアプリの中では実行しません（文字列として返すだけです）。

  ■ 訳した Python が、もとの擬似言語と同じ結果になる範囲
    エラーにならずに最後まで動く擬似言語のプログラムなら、訳した Python を python3 で動かした出力は、
    実行エンジン（runPseudo。同じ arrayBase）の出力と同じになります（テストで、実際に python3 を動かして確かめています）。
    もとのプログラムが実行中にエラーになる場合（配列の範囲外など）は、Python の側の動きは同じとは限りません
    （たとえば、要素番号 0 は、Python では「末尾の要素」として読めてしまいます）。
*/

import { PseudoFailure } from "../pseudo/errors";
import { tokenize } from "../pseudo/lexer";
import { parseProgram } from "../pseudo/parser";
import type { PseudoValue } from "../pseudo/types";
import { emitPython } from "./emitter";
import { TranslateFailure } from "./errors";

/** 訳せなかった理由1つ。line は擬似言語の行番号（1 から）。message は「3行目：」で始まる、やさしい日本語 */
export type TranslatePseudoError = { line: number; message: string };

/**
 * 訳すときの設定。
 *   arrayBase … 配列の要素番号の始まり。省略時は 1（実行エンジンの RunOptions と同じ）。
 *               runPseudo に渡すのと同じ値を渡してください。1 のときは、要素番号から 1 を引いた Python になります
 *   entry     … 最初に呼ぶ手続・関数と引数（実行エンジンの RunOptions の entry と同じ形）。省略できます。
 *               指定すると、「大域:」の宣言だけを訳したあと、最後に、その手続・関数を呼び出す行を足します。
 *               関数（戻り値がある）なら、戻り値を出力する行（print(…)）にします。
 *               引数に書けるのは、数・文字列・true/false・未定義（null）・それらの配列です
 */
export type TranslatePseudoOptions = {
  arrayBase?: 0 | 1;
  entry?: { name: string; args: PseudoValue[] };
};

/**
 * 訳した結果。
 *   成功：ok: true
 *     python  … Python のプログラム（改行区切り。字下げは半角スペース4つ）
 *     lineMap … Python の各行（0番目が1行目）が、擬似言語の何行目から来たか（対応がない行は 0。
 *               補助の関数・空行・else: の行など）
 *     notes   … 訳すときに補ったこと・書き方を変えたところの説明（画面にそのまま出せる文）
 *   失敗：ok: false と errors（いまは、いつも1件）
 */
export type TranslatePseudoResult =
  | { ok: true; python: string; lineMap: number[]; notes: string[] }
  | { ok: false; errors: TranslatePseudoError[] };

/** 失敗の結果を1つ作る（message には、ここで「3行目：」を付ける） */
function failure(line: number, message: string): TranslatePseudoResult {
  return { ok: false, errors: [{ line, message: `${line}行目：${message}` }] };
}

/**
 * 擬似言語のプログラムを、Python に訳す。
 *
 * @param source 擬似言語のプログラム（利用者が書いた文字列）
 * @param options 設定（配列の要素番号の始まり、最初に呼ぶ手続・関数）
 * @returns 訳した結果。例外は投げません
 *
 * 使い方の例：
 *   const result = translatePseudo("整数型: i, s ← 0\nfor (i を 1 から 3 まで 1 ずつ増やす)\n  s ← s + i\nendfor\ns を出力する");
 *   if (result.ok) console.log(result.python);
 *   //   s = 0
 *   //   for i in range(1, 4):
 *   //       s = s + i
 *   //   print(s)
 */
export function translatePseudo(source: string, options: TranslatePseudoOptions = {}): TranslatePseudoResult {
  try {
    if (typeof source !== "string") return failure(1, "訳す擬似言語のプログラムが、文字列ではありません");
    const arrayBase = options?.arrayBase === 0 ? 0 : 1;
    const entry = options?.entry && typeof options.entry.name === "string" ? options.entry : null;
    // Windows の改行（\r\n）は、行の対応がずれないように、先に \n にそろえる
    const text = source.replace(/\r\n?/g, "\n");
    const program = parseProgram(tokenize(text));
    return { ok: true, ...emitPython(program, text, { arrayBase, entry }) };
  } catch (e) {
    // 訳せない書き方（emitter.ts が見つけたもの）
    if (e instanceof TranslateFailure) return { ok: false, errors: [{ line: e.line, message: e.message }] };
    // 文法の誤り（実行エンジンの字句解析・構文解析が見つけたもの）。message には、もう「3行目：」が付いている
    if (e instanceof PseudoFailure) return { ok: false, errors: [{ line: e.detail.line, message: e.detail.message }] };
    // RangeError：JavaScript 自体の「呼出しが深すぎる」エラー。式や文の入れ子がとても深いと起こることがある
    if (e instanceof RangeError) return failure(1, "入れ子が深すぎるので、訳せません");
    // それ以外：このアプリの不具合。利用者のせいではないことが分かる文にする
    return failure(1, "訳している途中で、思いがけない問題が起きました（アプリの側の不具合かもしれません）");
  }
}
