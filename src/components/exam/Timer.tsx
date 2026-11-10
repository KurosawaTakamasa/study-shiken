/*
  ================================================================
  Timer：残り時間の表示
  ================================================================
  残り時間は、親の部品（解答画面）が「終了時刻 − 今の時刻」で計算して渡します。
  この部品は表示するだけで、時間を数えることはしません
  （数える場所を1か所にしておくと、表示と時間切れの判定がずれないため）。

  本番の CBT と同じく、画面上部の帯の右側に、大きめの数字で出します。
  残り5分を切ったら、色に加えて「残りわずか」の文字も出します
  （色の違いが分かりにくい人にも伝わるように）。

  数字には tabular-nums（数字の幅をそろえる書体の設定）を付けています。
  付けないと「1」と「8」で幅が違い、1秒ごとに表示が左右に揺れて読みにくいためです。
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
      <div className="rounded-md bg-white/10 px-3 py-1.5 text-sm" data-testid="timer">
        残り時間：制限なし
      </div>
    );
  }

  const warning = remaining <= WARNING_MS;
  return (
    <div
      data-testid="timer"
      className={`flex items-baseline rounded-md px-3 py-1 text-sm font-bold whitespace-nowrap ${
        warning ? "bg-ng text-white ring-2 ring-white" : "bg-white text-navy"
      }`}
    >
      {warning && <span className="mr-1.5">⚠ 残りわずか</span>}
      {/* 「残り時間」と数字の間の空白は、テストや読み上げで「残り時間 14:59」と1続きに読めるように入れている */}
      残り時間{" "}
      <span className="ml-1 text-xl tabular-nums sm:text-2xl">{formatRemaining(remaining)}</span>
    </div>
  );
}
