/*
  ================================================================
  擬似言語の実行エンジン：エラーの作り方
  ================================================================
  字句解析・構文解析・実行のどこで誤りを見つけても、同じ形（PseudoError）で知らせるための部品です。

  ■ しくみ
    誤りを見つけた場所では PseudoFailure を throw（投げる）します。
    throw すると、その場の処理を中断して、呼び出し元の try { } catch { } まで一気に戻れます。
    入口の runPseudo()（index.ts）が必ず catch して、RunResult の形に直して返すので、
    画面側に例外（エラーの throw）が飛んでいくことはありません。
*/

import type { PseudoError } from "./types";

/**
 * エンジンの中だけで使う「投げる用」のエラー。
 * JavaScript の Error を継承（もとの機能を引き継いで拡張）して、PseudoError を持たせています。
 */
export class PseudoFailure extends Error {
  /** 画面に返すエラーの中身 */
  readonly detail: PseudoError;

  constructor(detail: PseudoError) {
    super(detail.message);
    this.name = "PseudoFailure";
    this.detail = detail;
  }
}

/**
 * エラーを作って投げる。
 * メッセージの先頭に「3行目：」を付けます。初学者が「どの行を直せばよいか」をすぐ分かるようにするためです。
 *
 * @param kind エラーの種類（syntax＝文法、runtime＝実行中、limit＝上限超え）
 * @param line 行番号（1 から）
 * @param text 何がどうおかしいか（行番号は含めない）
 * @param column 桁（1 から。分かるときだけ）
 * @returns 返りません（必ず throw する）。戻り値の型 never は「ここから先には進まない」という意味です
 */
export function fail(kind: PseudoError["kind"], line: number, text: string, column?: number): never {
  const detail: PseudoError = { kind, line, message: `${line}行目：${text}` };
  if (column !== undefined) detail.column = column;
  throw new PseudoFailure(detail);
}
