/*
  ================================================================
  API のエラーの決まり（Cloudflare 移行の CF-2）
  ================================================================
  画面に見せてよいエラー（入力の誤り・ログインが必要 など）は ApiError で投げ、
  その文言と HTTP の状態番号（400・401 など）をそのまま返します。

  それ以外の、思いがけないエラー（DB の不具合・プログラムの誤り）は、中身を画面に返しません。
  エラーの文言には、表の名前や SQL など、内部のようすが含まれることがあり、
  それを外に見せると、攻撃の手がかりになるためです。画面には「サーバーで問題が起きました」とだけ返し、
  ログにはエラーの名前だけを残します（利用者の情報をログに書かない決まり。CLAUDE.md ルール3 の考え方）。
*/

/** 画面に文言をそのまま見せてよいエラー */
export class ApiError extends Error {
  /**
   * @param status HTTP の状態番号（400＝入力の誤り、401＝ログインが必要、403＝使えない、404＝見つからない、
   *   413＝送られてきたデータが大きすぎる〈共通テストの記録の保存。G-6〉 など）
   * @param message 画面に出す文言（やさしい日本語で）
   */
  constructor(
    readonly status: 400 | 401 | 403 | 404 | 409 | 413 | 429,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * 入力を確かめる関数を呼び、その関数が投げたエラーを「入力の誤り（400）」に直す。
 *
 * shared/ や packages/*-core の確かめる関数（parseExamDate など）は、ふつうの Error に
 * 利用者向けの文言を入れて投げます。それを ApiError に直して、文言を画面に返せるようにします。
 * ここを通さずに投げられたふつうの Error は、思いがけないエラーとして扱われ、文言は返りません。
 *
 * @param fn 入力を確かめる関数（例：() => parseExamDate(body.examDate, now)）
 * @returns fn が返した値
 * @throws ApiError(400) fn がエラーを投げたとき
 */
export function userInput<T>(fn: () => T): T {
  try {
    return fn();
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(400, e instanceof Error ? e.message : "入力が正しくありません");
  }
}
