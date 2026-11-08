/*
  ================================================================
  Timer：残り時間の表示
  ================================================================
  残り時間は、親の部品（解答画面）が「終了時刻 − 今の時刻」で計算して渡します。
  この部品は表示するだけで、時間を数えることはしません
  （数える場所を1か所にしておくと、表示と時間切れの判定がずれないため）。

  残り5分を切ったら、色に加えて「残りわずか」の文字も出します
  （色の違いが分かりにくい人にも伝わるように）。
*/

import { formatRemaining, WARNING_MS } from "../../../shared/exam-session";

/**
 * 残り時間を表示する。
 *
 * @param props.remaining 残り時間（ミリ秒）。null なら「制限なし」
 */
export function Timer({ remaining }: { remaining: number | null }) {
  if (remaining === null) {
    return (
      <div className="rounded bg-white/10 px-3 py-1 text-sm" data-testid="timer">
        残り時間：制限なし
      </div>
    );
  }

  const warning = remaining <= WARNING_MS;
  return (
    <div
      data-testid="timer"
      className={`rounded px-3 py-1 text-sm font-bold tabular-nums ${warning ? "bg-ng text-white" : "bg-white/10"}`}
    >
      {warning && <span className="mr-1">残りわずか</span>}
      残り時間 {formatRemaining(remaining)}
    </div>
  );
}
