/*
  ================================================================
  ShowMore：長い出力・長いトレース表を、少しずつ表示するための「続きを表示」のボタン
  ================================================================
  出力の欄（PlaygroundScreen.tsx の OutputList）とトレース表（TraceTable.tsx）の両方で使うので、
  別のファイルに分けています（2026-11-21 にトレース表を別のファイルに切り出したときに、ここへ移しました）。

  "use client" は書いていません。この部品は、"use client" の付いた PlaygroundScreen.tsx の中から
  使われるので、そこから先はすべてブラウザで動く部品として扱われるためです
  （"use client" は「サーバーの部品からブラウザの部品に切り替わる入口」にだけ書けばよい、という Next.js の決まり）。
*/

import { Button } from "@/components/ui/Button";

/** 長い出力・長いトレース表を、最初に何行まで表示するか（「続きを表示」で、この数ずつ増やす） */
export const PAGE_SIZE = 200;

/**
 * 「続きを表示」のボタン（全部を表示しているときは、何も出さない）。
 * 何万行もの表を一度に描くと、ブラウザが重くなるので、少しずつ表示します。
 *
 * @param props.total 全部の行数
 * @param props.shown いま表示している行数
 * @param props.onMore ボタンを押したときに呼ぶ関数
 */
export function ShowMore({ total, shown, onMore }: { total: number; shown: number; onMore: () => void }) {
  if (total <= shown) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button variant="secondary" onClick={onMore}>
        続きを表示
      </Button>
      <span className="text-sm text-sub">
        {total} 行のうち、最初の {shown} 行を表示しています。
      </span>
    </div>
  );
}
