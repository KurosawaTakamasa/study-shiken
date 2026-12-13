/*
  ================================================================
  擬似言語 → Python の翻訳：エラーの形
  ================================================================
  訳している途中で「この書き方は訳せない」と分かったときに使う、エラーの入れ物と、投げるための関数です。
  逆向きの翻訳（shared/py2pseudo/errors.ts）と同じ作りにしています。

  ■ なぜ例外（throw）を使うのか
    例外とは、処理を途中でやめて、呼び出し元の catch まで一気に戻るしくみです。
    式を書き出す関数は、式の中の式…と何段にも重なって呼ばれます。奥のほうで「訳せない」と分かったときに、
    1段ずつ「失敗しました」を返していくと、どの関数にも同じ確認を書くことになり、読みにくくなります。
    そこで、ここで決めた TranslateFailure を投げ、入口（index.ts の translatePseudo）でまとめて受け止めて、
    ふつうの戻り値（ok: false）に直します。入口の外へは、例外を投げません。
*/

/** 訳せなかったことを表す例外。line は擬似言語のプログラムの行番号（1 から） */
export class TranslateFailure extends Error {
  readonly line: number;

  constructor(line: number, detail: string) {
    // メッセージの先頭に「3行目：」を付ける（実行エンジンのエラーと同じ形。どの行を直せばよいかが、すぐ分かるように）
    super(`${line}行目：${detail}`);
    this.name = "TranslateFailure";
    this.line = line;
  }
}

/**
 * 訳せないことを知らせる（TranslateFailure を投げる）。
 * 戻り値の型 never は「この関数は決して戻ってこない（必ず投げる）」という意味です。
 *
 * @param line 擬似言語の行番号
 * @param detail 理由（やさしい日本語。行番号は付けない。ここで「3行目：」を前に付ける）
 */
export function fail(line: number, detail: string): never {
  throw new TranslateFailure(line, detail);
}
