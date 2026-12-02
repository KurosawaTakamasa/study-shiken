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

/** 表に入れられる値（D1 の bind に渡せる形） */
type SqlValue = string | number | null;

/**
 * JavaScript の値を、表に入れる形に直す（真偽値は 0・1、配列・オブジェクトは JSON の文字列、undefined は NULL）。
 *
 * @param v 入れたい値
 */
export function toSql(v: unknown): SqlValue {
  if (v === undefined || v === null) return null;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "number" || typeof v === "string") return v;
  return JSON.stringify(v);
}

/**
 * 1行を足す SQL の文を作る（実行はしない。env.DB.batch にまとめて渡せるように、文だけを返す）。
 * createdAt・updatedAt は、渡した時刻 at で入れます（今の Amplify のモデルと同じ項目）。
 *
 * where を渡すと「条件に合うときだけ足す」文になります（INSERT … SELECT … WHERE 条件）。
 * D1 の batch は、中の文を順に1つのトランザクション（全部成功するか、全部取り消すか）で実行します。
 * そこで、たとえば「セッションがまだ解答中なら、受験の結果を足す」→「受験の結果があれば、問題ごとの記録を足す」
 * →「セッションを提出済みにする」と並べると、同時に2回提出されても、2回目は何も足されません
 * （DynamoDB の TransactWrite ＋ ConditionExpression の置きかえ）。足されたかは、結果の meta.changes で分かります。
 *
 * ■ 表と項目の名前について
 *   表の名前（table）と項目の名前（row のキー）は SQL の文につなげて書くので、
 *   必ずプログラムの中で決めた名前だけを渡します（画面から届いた値を、キーにしない）。値はすべて ? で渡します。
 *
 * @param db D1 のデータベース
 * @param table 表の名前（例："Attempt"）
 * @param row 足す行（項目の名前 → 値）。createdAt・updatedAt は入れなくてよい
 * @param at 作った時刻（ISO 8601）
 * @param where 条件（例："EXISTS (SELECT 1 FROM ExamSession WHERE id = ? AND status = 'in_progress')"）。省略なら必ず足す
 * @param whereParams 条件の ? に入れる値
 * @returns 実行前の SQL の文
 */
export function insertRow(
  db: D1Database,
  table: string,
  row: Record<string, unknown>,
  at: string,
  where?: string,
  whereParams: unknown[] = [],
): D1PreparedStatement {
  const full: Record<string, unknown> = { ...row, createdAt: row.createdAt ?? at, updatedAt: at };
  const columns = Object.keys(full);
  const marks = columns.map(() => "?").join(", ");
  const sql = where
    ? `INSERT INTO ${table} (${columns.join(", ")}) SELECT ${marks} WHERE ${where}`
    : `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${marks})`;
  return db.prepare(sql).bind(...columns.map((c) => toSql(full[c])), ...whereParams.map(toSql));
}
