/*
  ================================================================
  D1（データベース）を使うときの小さな道具（Cloudflare 移行の CF-2）
  ================================================================
  D1 は SQLite（1つのファイルに収まる、小さな SQL のデータベース）を Cloudflare が預かるサービスです。
  プログラムからは、次のように使います。
    env.DB.prepare("SELECT … WHERE userId = ?").bind(値).first()   … 1行読む
    env.DB.prepare(…).bind(…).all()                                … 何行も読む
    env.DB.prepare(…).bind(…).run()                                … 書く（結果の meta.changes に、変わった行の数）
    env.DB.batch([文1, 文2])                                         … まとめて1回で実行。途中で失敗したら全部取り消す

  ■ なぜ「?」で値を渡すのか（セキュリティ）
    SQL の文に、画面から届いた値を文字列でつなげて書くと、値の中に SQL を混ぜられたとき、
    その SQL が実行されてしまいます（SQL インジェクション）。
    「?」の場所に bind で値を渡すと、値は必ず「ただの値」として扱われるので、このおそれがありません。
    この API では、SQL の文に値を直接つなげて書くことはしません。

  このファイルには、表の形と JavaScript の値の形の違い（真偽値は 0・1、JSON は文字列）を埋める関数を置きます。
*/

/** 今の時刻を、表に入れる形（ISO 8601 の文字列）で返す */
export function nowIso(now: Date = new Date()): string {
  return now.toISOString();
}

/**
 * 表から読んだ 0・1 を、真偽値に直す（SQLite には真偽の型がないため、0・1 で入れている）。
 *
 * @param v 表から読んだ値（0・1・NULL）
 * @returns true・false。NULL なら null
 */
export function toBool(v: unknown): boolean | null {
  if (v === null || v === undefined) return null;
  return v === 1 || v === true;
}

/**
 * 真偽値を、表に入れる 0・1 に直す。
 *
 * @param v 真偽値（null・undefined なら NULL を入れる）
 */
export function fromBool(v: boolean | null | undefined): 0 | 1 | null {
  if (v === null || v === undefined) return null;
  return v ? 1 : 0;
}

/**
 * 表の JSON の項目（TEXT）を、JavaScript の値に直す。
 * 表には CHECK (json_valid(…)) を付けているので、壊れた JSON は入っていない前提です。
 *
 * @param text 表から読んだ文字列
 * @returns JSON を読んだ値。NULL なら null
 */
export function parseJson<T>(text: unknown): T | null {
  if (typeof text !== "string") return null;
  return JSON.parse(text) as T;
}
