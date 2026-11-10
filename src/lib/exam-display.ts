/*
  ================================================================
  useInvertColors・useAnswerPaneWidth：解答画面の見え方の設定を読み書きするフック（M5）
  ================================================================
  白黒反転と、解答の欄の幅です（決まりは shared/exam-display.ts）。
  どちらも「このブラウザでの好み」なので、localStorage にだけ保存します
  （文字の大きさと違って、サーバーには送りません。端末の画面の大きさや明るさで、好みが変わるため）。

  読み方は useFontScale（src/lib/font-scale.ts）と同じです。
    - ブラウザで表示が始まるまでは、標準の値（反転なし・標準の幅）を返す
      （サーバーには localStorage がないので、最初の表示をそろえ、ハイドレーションのエラーを防ぐため）
    - 表示が始まったら、localStorage の値を使う
    - 変えたら、すぐ localStorage に保存する
*/

import { useState } from "react";

import { ANSWER_PANE_WIDTH, clampPaneWidth } from "../../shared/exam-display";
import {
  loadAnswerPaneWidth,
  loadInvertColors,
  saveAnswerPaneWidth,
  saveInvertColors,
} from "@/lib/guest-storage";
import { useMounted } from "@/lib/use-mounted";

/**
 * 白黒反転の入・切と、切り替える関数を返す。
 *
 * @returns [入なら true, 入・切を決める関数（localStorage にも保存する）]
 */
export function useInvertColors(): [boolean, (on: boolean) => void] {
  const mounted = useMounted();
  const [changed, setChanged] = useState<boolean | null>(null); // この画面で変えた値（変えていなければ null）
  const value = changed ?? (mounted ? loadInvertColors() : false);
  const set = (on: boolean) => {
    setChanged(on);
    saveInvertColors(on);
  };
  return [value, set];
}

/**
 * 解答の欄の幅（px）と、変える関数を返す。
 *
 * ドラッグの間は1秒に何十回も幅が変わるので、そのたびに保存しなくてよいように、
 * 「保存するか」を引数で選べるようにしています（ドラッグを終えたとき・キーで動かしたときだけ保存する）。
 *
 * @returns [今の幅, 幅を変える関数（範囲に収める。save が true なら localStorage にも保存する）]
 */
export function useAnswerPaneWidth(): [number, (px: number, save?: boolean) => void] {
  const mounted = useMounted();
  const [changed, setChanged] = useState<number | null>(null); // この画面で変えた値（変えていなければ null）
  const value = changed ?? (mounted ? loadAnswerPaneWidth() : ANSWER_PANE_WIDTH.default);
  const set = (px: number, save = false) => {
    const w = clampPaneWidth(px);
    setChanged(w);
    if (save) saveAnswerPaneWidth(w);
  };
  return [value, set];
}
