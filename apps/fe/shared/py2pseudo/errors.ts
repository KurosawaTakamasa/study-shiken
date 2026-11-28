/*
  ================================================================
  Python → 擬似言語の翻訳：エラーの形
  ================================================================
  訳している途中で「この書き方は訳せない」と分かったときに使う、エラーの入れ物と、投げるための関数です。

  ■ なぜ例外（throw）を使うのか
    例外とは、処理を途中でやめて、呼び出し元の catch まで一気に戻るしくみです。
    字句解析・構文解析・型の推測・書き出しは、関数が何段にも重なって呼ばれています。
    奥のほうで誤りを見つけたときに、1段ずつ「失敗しました」を返していくと、どの関数にも
    同じ確認を書くことになり、読みにくくなります。そこで、ここで決めた TranslateFailure を投げ、
    入口（index.ts の translatePython）でまとめて受け止めて、ふつうの戻り値（ok: false）に直します。
    入口の外へは、例外を投げません（shared/pseudo/index.ts と同じ約束）。
*/

/** 訳せなかったことを表す例外。line は Python のプログラムの行番号（1 から） */
export class TranslateFailure extends Error {
  readonly line: number;
  /** 行番号を付ける前の、理由の文（例：「class（クラス）は訳せません」） */
  readonly detail: string;

  constructor(line: number, detail: string) {
    super(`${line}行目：${detail}`);
    this.line = line;
    this.detail = detail;
  }
}

/**
 * 訳せないことを知らせる（TranslateFailure を投げる）。
 * 戻り値の型 never は「この関数は決して戻ってこない（必ず投げる）」という意味です。
 * こう書いておくと、TypeScript が「この行より後には進まない」と分かるので、呼んだ側の型の確認が楽になります。
 *
 * @param line Python の行番号
 * @param message 理由（やさしい日本語。行番号は付けない。ここで「3行目：」を前に付ける）
 */
export function fail(line: number, message: string): never {
  throw new TranslateFailure(line, message);
}
