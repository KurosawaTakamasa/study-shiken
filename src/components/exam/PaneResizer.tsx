"use client";
/*
  ================================================================
  PaneResizer：問題文の欄と解答の欄の境目（ドラッグで解答の欄の幅を変える）
  ================================================================
  本番の CBT（IPA の受験者向けチュートリアル）では、問題文の欄と解答の欄の境目を動かして、
  それぞれの幅を変えられます。それに合わせた部品です（M5。決まりは shared/exam-display.ts）。

  ■ 操作のしかた
    - マウス・指：境目をつかんで左右に動かす（左へ動かすと解答の欄が広がる）
    - キーボード：境目を Tab で選び、← → キーで動かす（マウスが使えない人も操作できるように）

  ■ アクセシビリティ
    role="separator" ＋ aria-valuenow などで、読み上げソフトに「動かせる境目で、今の幅はいくつか」を伝えます
    （WAI-ARIA の「ウィンドウの分割（Window Splitter）」の書き方）。

  ■ Pointer Events
    マウス・指・ペンをまとめて扱えるブラウザのしくみです。setPointerCapture を呼ぶと、
    ドラッグの途中で指が境目の外に出ても、離すまでこの部品に動きが届き続けます。

  大きい画面（横幅 1024px 以上）でだけ表示します。スマホでは解答の欄が問題文の下に来るので、幅を変える必要がないためです。
  "use client" にしているのは、ドラッグ・キー操作というブラウザでの操作を扱うためです。
*/

import { useRef } from "react";

import { ANSWER_PANE_WIDTH } from "../../../shared/exam-display";

/**
 * 問題文の欄と解答の欄の境目。
 *
 * @param props.width 今の解答の欄の幅（px）
 * @param props.onChange 幅を変えるときに呼ぶ関数（新しい幅と、保存するかを渡す。範囲に収めるのは受け取る側）
 */
export function PaneResizer({ width, onChange }: { width: number; onChange: (px: number, save: boolean) => void }) {
  // ドラッグを始めたときの、指の位置と幅（ドラッグしていないときは null）
  const drag = useRef<{ x: number; width: number } | null>(null);
  // ドラッグの途中で最後に計算した幅（離したときに、この値を保存する）
  const last = useRef(width);

  /** ドラッグの途中：始めた位置から動いた分だけ幅を変える（左へ動かすと、右にある解答の欄が広がる） */
  function widthAt(clientX: number): number {
    const d = drag.current!;
    return d.width + (d.x - clientX);
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="解答の欄の幅（← → キーで変えられます）"
      aria-valuenow={width}
      aria-valuemin={ANSWER_PANE_WIDTH.min}
      aria-valuemax={ANSWER_PANE_WIDTH.max}
      tabIndex={0}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, width };
        last.current = width;
        e.currentTarget.setPointerCapture(e.pointerId);
        e.preventDefault(); // ドラッグの間に、問題文の文字が選択されないように
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        last.current = widthAt(e.clientX);
        onChange(last.current, false);
      }}
      onPointerUp={() => {
        if (!drag.current) return;
        drag.current = null;
        onChange(last.current, true); // 離したときにだけ保存する
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onKeyDown={(e) => {
        // ← で解答の欄を広げ、→ で狭める（境目が動く向きと同じ）
        if (e.key === "ArrowLeft") onChange(width + ANSWER_PANE_WIDTH.step, true);
        else if (e.key === "ArrowRight") onChange(width - ANSWER_PANE_WIDTH.step, true);
        else return;
        e.preventDefault(); // ← → で画面が横に動かないように
      }}
      /*
        touch-none ＝ 指で触ったときに、画面のスクロールではなくドラッグとして扱う。
        解答の欄と同じく上に貼り付け（sticky）、長い問題文を下まで読んでも、境目をつかめるようにする。
      */
      className={
        "group hidden w-3 shrink-0 cursor-col-resize touch-none items-center justify-center self-start rounded " +
        "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel " +
        "lg:sticky lg:top-24 lg:flex lg:h-[60vh]"
      }
    >
      {/* つまみの見た目（縦の線）。意味は aria-label で伝えるので、読み上げでは隠す */}
      <span aria-hidden className="h-16 w-1 rounded-full bg-line group-hover:bg-navy2 group-active:bg-navy" />
    </div>
  );
}
