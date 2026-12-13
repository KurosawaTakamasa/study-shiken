/*
  ================================================================
  Python → 擬似言語の翻訳：入口
  ================================================================
  Python のプログラムを、基本情報技術者試験 科目B の擬似言語に訳します。
  画面側が使うのは、このファイルの translatePython だけです。

  ■ 処理の流れ
      Python の文字列
        → 字句解析（lexer.ts）   … 単語（トークン）に分ける。字下げを indent・dedent の目印にする
        → 構文解析（parser.ts）  … 木（AST）に組み立てる。訳せない書き方は、ここでエラーにする
        → 書き直し（desugar.ts） … 内包表記・sum( )・in・条件式などを、for 文や if 文に開く
        → 型の推測（infer.ts）   … 変数ごとの型（整数型・文字列型の配列 など）を決める
        → 書き出し（emitter.ts） … 擬似言語の文字列にする
        → 確認                   … 書き出した擬似言語を、実行エンジンの構文解析（parsePseudo）にかけて、
                                    文法の誤りがないことを確かめる（このアプリの不具合で、動かない擬似言語を
                                    見せてしまわないようにするため）

  ■ 約束
    ・例外を外に投げません（shared/pseudo/index.ts と同じ約束）。訳せないときは ok: false と errors を返します。
    ・ブラウザの中だけで動きます。DOM や Node.js だけの機能、サーバーへの送信は使いません。
    ・eval や new Function は使いません。利用者が書いた文字列を JavaScript として実行すると、
      書き方しだいで、ページの中のデータを読んだり、外へ送ったりできてしまうおそれがあるからです。
      このファイル群は、文字列を読んで、別の文字列を作るだけです。
*/

import { parsePseudo } from "../pseudo/index";
import { desugar } from "./desugar";
import { emitPseudo } from "./emitter";
import { TranslateFailure } from "./errors";
import { Analyzer } from "./infer";
import { tokenizePython } from "./lexer";
import { parsePython } from "./parser";

/** 訳せなかった理由1つ。line は Python の行番号（1 から）。message は「3行目：」で始まる、やさしい日本語 */
export type TranslateError = { line: number; message: string };

/**
 * 訳した結果。
 *   成功：ok: true
 *     pseudo   … 擬似言語のプログラム（改行区切り。字下げは半角スペース2つ）
 *     lineMap  … 擬似言語の各行（0番目が1行目）が、Python の何行目から来たか（対応がない行は 0）
 *     notes    … 訳すときに補ったこと・気をつけること
 *   失敗：ok: false と errors
 */
export type TranslateResult =
  | { ok: true; pseudo: string; lineMap: number[]; notes: string[] }
  | { ok: false; errors: TranslateError[] };

/** 失敗の結果を1つ作る */
function failure(line: number, message: string): TranslateResult {
  return { ok: false, errors: [{ line, message: `${line}行目：${message}` }] };
}

/**
 * Python のプログラムを、擬似言語に訳す。
 *
 * @param source Python のプログラム（利用者が書いた文字列）
 * @param options arrayBase … 配列の要素番号を 1 から数えるか（既定）、0 から数えるか。
 *                訳した結果は、同じ arrayBase で runPseudo に渡すと、Python と同じ結果になるように書きます
 * @returns 訳した結果。例外は投げません
 *
 * 使い方の例：
 *   const result = translatePython("s = 0\nfor i in range(1, 4):\n    s += i\nprint(s)");
 *   if (result.ok) console.log(result.pseudo);
 *   //   整数型: s, i
 *   //
 *   //   s ← 0
 *   //   for (i を 1 から 3 まで 1 ずつ増やす)
 *   //     s ← s + i
 *   //   endfor
 *   //   s を出力する
 */
export function translatePython(source: string, options: { arrayBase?: 0 | 1 } = {}): TranslateResult {
  try {
    if (typeof source !== "string") return failure(1, "訳す Python のプログラムが、文字列ではありません");
    const arrayBase = options?.arrayBase === 0 ? 0 : 1;
    const tokens = tokenizePython(source);
    const parsed = parsePython(tokens);
    if (parsed.length === 0) return failure(1, "訳す Python のプログラムがありません");
    // 書き直しで新しく作る変数（total・found など）が、もとの名前と重ならないように、出てくる名前をすべて渡す
    const usedNames = new Set(tokens.filter((t) => t.kind === "name").map((t) => t.text));
    // f 文字列の { } の中の名前は、まだ文字列のまま（トークンに分かれていない）なので、名前らしい並びを拾って足す
    for (const token of tokens) {
      for (const part of token.parts ?? []) {
        if (part.kind !== "text") for (const word of part.source.match(/[A-Za-z_]\w*/g) ?? []) usedNames.add(word);
      }
    }
    const program = desugar(parsed, usedNames);
    if (program.length === 0) return failure(1, "訳す Python のプログラムがありません");
    const analyzer = new Analyzer(program);
    const result = emitPseudo(program, analyzer, arrayBase);

    // 書き出した擬似言語が、実行エンジンの文法に合っているかを確かめる（ファイルの先頭の「確認」）
    const check = parsePseudo(result.pseudo);
    if (!check.ok) {
      const line = result.lineMap[check.error.line - 1] || 1;
      return failure(line, `うまく訳せませんでした（アプリの側の不具合かもしれません：${check.error.message}）`);
    }
    return { ok: true, pseudo: result.pseudo, lineMap: result.lineMap, notes: result.notes };
  } catch (e) {
    if (e instanceof TranslateFailure) return { ok: false, errors: [{ line: e.line, message: e.message }] };
    // RangeError：JavaScript 自体の「呼出しが深すぎる」エラー。入れ子がとても深いと起こることがある
    if (e instanceof RangeError) return failure(1, "入れ子が深すぎるので、訳せません");
    // それ以外：このアプリの不具合。利用者のせいではないことが分かる文にする
    return failure(1, "訳している途中で、思いがけない問題が起きました（アプリの側の不具合かもしれません）");
  }
}
