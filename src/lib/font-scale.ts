/*
  ================================================================
  useFontScale：問題文の文字の大きさを読み書きするフック（M5）
  ================================================================
  解答画面・1問ずつモード・結果画面で、同じ文字の大きさを使うための部品です。
  （M5 の担当者が、ログイン中の人の UserSettings〈サーバー〉への保存を足す。今はこのブラウザの localStorage だけ）
*/

import { useState } from "react";

import { loadFontScale, saveFontScale } from "@/lib/guest-storage";
import { useMounted } from "@/lib/use-mounted";

/**
 * 文字の大きさ（%）と、変える関数を返す。
 * ブラウザで表示が始まるまでは 100（標準）を返す（サーバーとブラウザで表示が食い違わないように）。
 *
 * @returns [今の大きさ, 大きさを変える関数（保存もする）]
 */
export function useFontScale(): [number, (scale: number) => void] {
  const mounted = useMounted();
  const [changed, setChanged] = useState<number | null>(null); // この画面で変えた値（変えていなければ null）
  const scale = changed ?? (mounted ? loadFontScale() : 100);

  function update(next: number) {
    setChanged(next);
    saveFontScale(next);
  }
  return [scale, update];
}
