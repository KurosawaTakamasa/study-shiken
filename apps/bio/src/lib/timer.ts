/*
  ================================================================
  残り時間の計算（模擬試験の30分・60分）
  ================================================================
  残り時間は「終わる時刻 − 今の時刻」で毎回計算します。1秒ずつ数を減らす方法だと、
  画面を別のタブにしている間にタイマーが止まったり遅れたりして、ずれていくためです。
*/

/**
 * 残りの秒数を返す（0 より小さくはならない）。
 *
 * @param endsAt 終わる時刻（ミリ秒。Date.now() と同じ単位）
 * @param now 今の時刻（ミリ秒）
 * @returns 残りの秒数（切り上げ）
 */
export function remainingSeconds(endsAt: number, now: number): number {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

/**
 * 秒数を「89:05」の形にする。
 *
 * @param seconds 秒数
 * @returns 分:秒（秒は2けた）
 */
export function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
