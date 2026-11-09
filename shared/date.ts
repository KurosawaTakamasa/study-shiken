/*
  ================================================================
  日付（Asia/Tokyo）の計算
  ================================================================
  サーバー（Lambda）の時計は UTC（世界の標準時。日本より9時間遅い）で動いているので、
  「今日」「7日後」などを、そのまま new Date() で数えると、日本の日付とずれることがあります
  （例：日本の朝8時は、UTC ではまだ前の日の夜11時）。
  そこで、日付は必ずこのファイルの関数で、日本の日付（Asia/Tokyo）として数えます。
  受験日カウントダウン・連続学習日数（M11）でも使います。
*/

/** 日本の時差（UTC より9時間進んでいる）。日本には夏時間がないので、いつも9時間 */
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/**
 * ある時刻の、日本の日付を "YYYY-MM-DD" の形で返す。
 *
 * @param d 時刻
 * @returns 例："2026-11-09"
 */
export function jstDate(d: Date): string {
  // 9時間進めた時刻を UTC として読むと、日本の日付になる
  return new Date(d.getTime() + JST_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * 日本の日付に、日数を足す。
 *
 * @param date "YYYY-MM-DD"
 * @param days 足す日数（引くときはマイナス）
 * @returns "YYYY-MM-DD"
 */
export function addDays(date: string, days: number): string {
  const t = Date.parse(`${date}T00:00:00Z`) + days * 24 * 60 * 60 * 1000;
  return new Date(t).toISOString().slice(0, 10);
}
