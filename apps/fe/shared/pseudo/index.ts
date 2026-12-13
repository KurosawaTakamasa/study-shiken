/*
  ================================================================
  擬似言語の実行エンジン：入口
  ================================================================
  画面側が使うのは、このファイルの関数だけです。
    runPseudo(source, options)  … プログラムを実行して、出力・トレース・エラーを返す
    parsePseudo(source)         … 実行はせず、文法だけを確かめて、手続・関数の一覧を返す
    formatPseudoValue(value)    … 値（戻り値など）を、トレース表と同じ形の文字列にする

  runPseudo と parsePseudo は「例外を外に投げない」ことを約束しています。
  例外（エラーの throw）とは、処理を中断して呼び出し元に知らせるしくみです。
  画面側で受け止め忘れると画面全体が止まってしまうので、ここで必ず受け止めて、
  ふつうの戻り値（ok: false と error）に直して返します。

  また、DOM（ブラウザの画面を操作する機能）や Node.js だけの機能は使っていません。
  ブラウザでも、テスト（Vitest）でも、同じように動く「純粋な関数」です。
  利用者が書いたプログラムはブラウザの中だけで動き、サーバーには送りません。
*/

import { PseudoFailure } from "./errors";
import { Interpreter } from "./interpreter";
import { tokenize } from "./lexer";
import { parseProgram } from "./parser";
import type { ParseResult, PseudoError, PseudoValue, RunOptions, RunResult } from "./types";
import { formatValue } from "./values";

export type {
  ParseResult,
  ProcedureInfo,
  PseudoClassDef,
  PseudoError,
  PseudoInstance,
  PseudoValue,
  RunOptions,
  RunResult,
  TraceStep,
} from "./types";

/**
 * 受け止めた例外を、画面に返すエラーの形に直す。
 *
 * @param e catch で受け止めたもの（何が投げられたか分からないので、型は unknown）
 * @param line エンジンの外から来た例外のときに使う行番号
 */
function toPseudoError(e: unknown, line: number): PseudoError {
  // エンジンが自分で投げたエラー：そのまま返す
  if (e instanceof PseudoFailure) return e.detail;
  // RangeError のうち「Invalid string length」「Invalid array length」は、文字列・配列が JavaScript の限界より
  // 大きくなったときのエラー。上限（interpreter.ts の MAX_STRING_LENGTH など）で先に止めるので、ふつうは起きないが、
  // 起きたときに「入れ子が深すぎる」という、内容と違う文にしないように見分ける
  if (e instanceof RangeError && /Invalid (string|array) length/.test(e.message)) {
    return {
      kind: "limit",
      line,
      message: `${line}行目：文字列か配列が大きくなりすぎたので、止めました。繰返しの中で、文字列をつなげ続けたり、配列に追加し続けたりしていないか、確かめてください`,
    };
  }
  // それ以外の RangeError：JavaScript 自体の「呼出しが深すぎる」エラー。
  // 再帰や式の入れ子がとても深いと、呼出しの深さの上限（maxCallDepth）より先にこちらが起きることがある
  if (e instanceof RangeError) {
    return {
      kind: "limit",
      line,
      message: `${line}行目：手続・関数の呼出しや式の入れ子が深くなりすぎたので、止めました。再帰が終わる条件があるか、確かめてください`,
    };
  }
  // それ以外：エンジンの不具合。利用者のせいではないことが分かる文にする
  return {
    kind: "runtime",
    line,
    message: `${line}行目：実行中に、思いがけない問題が起きました（アプリの側の不具合かもしれません）`,
  };
}

/**
 * 実行する前（字句解析・構文解析・実行の準備）に受け止めた例外を、エラーの形に直す。
 * kind は、どれも "syntax"（実行する前に見つかる誤り）にそろえます。
 * 画面は「syntax なら、何も実行していないので、実行の回数を減らさない」としているので、
 * 式の入れ子が深すぎて読めなかったとき（もとは limit）や、設定の誤り（もとは runtime）でも、
 * 回数が減らないようにするためです。
 *
 * @param e catch で受け止めたもの
 */
function toBeforeRunError(e: unknown): PseudoError {
  const error = toPseudoError(e, 1);
  if (e instanceof RangeError && error.kind === "limit" && !/Invalid (string|array) length/.test(e.message)) {
    // 読む途中の「深すぎる」エラーは、再帰ではなく、かっこなどの入れ子が深すぎる式のせい
    error.message = "1行目：式の入れ子（かっこなど）が深すぎるので、プログラムを読めませんでした。式を分けて書いてください";
  }
  return { ...error, kind: "syntax" };
}

/**
 * 擬似言語のプログラムを実行する。
 *
 * @param source 擬似言語のプログラム（利用者が書いた文字列）
 * @param options 実行の設定（配列の要素番号の始まり、文の数の上限、最初に呼ぶ手続・関数、クラスの定義など）
 * @returns 実行の結果。成功なら ok: true、失敗なら ok: false と error。例外は投げません
 *
 * 使い方の例：
 *   const result = runPseudo("整数型: x ← 3\nx × 2 を出力する");
 *   if (result.ok) console.log(result.output);       // ["6"]
 *   else console.log(result.error.message);          // 「2行目：…」
 */
export function runPseudo(source: string, options: RunOptions = {}): RunResult {
  // 1. 字句解析と構文解析（ここでの失敗は、文法の誤りか、設定で渡したクラスの定義の誤り。まだ何も実行していない。
  //    kind は "syntax" にそろえる。toBeforeRunError を参照）
  let interpreter: Interpreter;
  try {
    interpreter = new Interpreter(parseProgram(tokenize(source)), options);
  } catch (e) {
    return { ok: false, error: toBeforeRunError(e), output: [], trace: [], steps: 0, traceTruncated: false };
  }

  // 2. 実行（失敗しても、そこまでの出力とトレースは返す）
  try {
    const outcome = interpreter.run();
    // 「改行を出力する」を使うプログラムで、改行しないまま残った行を出力に足す（interpreter.ts の flushOutput）
    interpreter.flushOutput();
    const result: RunResult = {
      ok: true,
      output: interpreter.output,
      trace: interpreter.trace,
      steps: interpreter.steps,
      traceTruncated: interpreter.traceTruncated,
    };
    if (outcome.returnValue !== undefined) result.returnValue = outcome.returnValue;
    return result;
  } catch (e) {
    // 止まったときも、そこまでに出力した途中の行は見せる
    interpreter.flushOutput();
    return {
      ok: false,
      error: toPseudoError(e, interpreter.currentLine),
      output: interpreter.output,
      trace: interpreter.trace,
      steps: interpreter.steps,
      traceTruncated: interpreter.traceTruncated,
    };
  }
}

/**
 * 文法だけを確かめる（実行はしない）。
 * 画面で、入力中に誤りを知らせたり、「どの手続・関数を呼ぶか」の選択肢を作ったりするのに使えます。
 *
 * @param source 擬似言語のプログラム
 * @returns 文法が正しければ手続・関数の一覧など、誤りがあれば error。例外は投げません
 */
export function parsePseudo(source: string): ParseResult {
  try {
    const program = parseProgram(tokenize(source));
    return {
      ok: true,
      procedures: program.procedures.map((p) => ({
        name: p.name,
        params: p.params.map((param) => ({ name: param.name, type: param.type.text })),
        returnType: p.returnType ? p.returnType.text : null,
        line: p.line,
      })),
      // 「大域:」の宣言だけなら、手続・関数の外に「実行する文」はないとみなす
      hasTopLevel: program.topLevel.some((stmt) => !(stmt.kind === "decl" && stmt.global)),
    };
  } catch (e) {
    return { ok: false, error: toBeforeRunError(e) };
  }
}

/**
 * 値を、トレース表（TraceStep の vars）と同じ形の文字列にする。
 * 画面で戻り値（returnValue）を見せるときに使えます。
 * インスタンスは循環していることがあり、JSON.stringify ではエラーになるので、この関数を使ってください。
 *
 * @param value 値（例：3、"abc"、[1, 2]、インスタンス）
 * @returns 表示用の文字列（例："3"、"\"abc\""、"{1, 2}"、"ListElement{val: 5, next: 未定義}"）
 */
export function formatPseudoValue(value: PseudoValue): string {
  // 長い配列・文字列は、トレース表と同じく途中を省きます（values.ts の formatValue）
  return formatValue(value);
}
