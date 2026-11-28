"use client";
/*
  ================================================================
  ProgramEditor：行番号つきの、プログラムを書く欄
  ================================================================
  擬似言語を書く欄（PlaygroundScreen）と、Python を書く欄（PythonTranslator）の両方で使う部品です。
  はじめは PlaygroundScreen.tsx の中にありましたが、Python の欄でも同じ作りを使うので、このファイルに分けました。
  同じ部品を使うと、Tab キーや Esc の動き、行番号の出し方が、2つの欄でそろいます。

  "use client" ＝ ブラウザで動く部品（キーの操作に合わせて文字を入れるため）。
*/

import { useRef, type KeyboardEvent } from "react";

import { SOURCE_MAX_LENGTH } from "@/lib/playground-storage";

/**
 * プログラムを書く欄（行番号つき）。
 *
 * @param props.id 入力欄の id（<label> と結ぶ）
 * @param props.label 欄の名前（<label> に出す文字。例：「プログラム」「Python のプログラム」）
 * @param props.value いまのプログラム
 * @param props.onChange 書き換えられたときに呼ぶ関数
 * @param props.errorLines エラーのあった行番号の並び（印「×」を付ける）。なければ空の配列
 * @param props.highlightLine 目印を付ける行番号（訳した擬似言語の行に対応する Python の行など）。なければ null
 * @param props.indentWidth Tab キーで入れる半角スペースの数（擬似言語は2つ、Python は4つ）
 * @param props.gutterTestId 行番号の列に付ける data-testid（画面の通し確認で使う）
 *
 * ■ 行番号の出し方
 *   行番号の列と入力欄（textarea）を、横に並べているだけの簡単な方式です。
 *   入力欄の高さを「行数＋1 行」にして、欄の中で縦にスクロールしないようにしているので、
 *   行番号と行がずれません（縦のスクロールは、ページ全体で行います）。
 *   長い行は折り返さず（wrap="off"）、入力欄の中だけ横にスクロールします。折り返すと、
 *   1行が画面の2行になって、行番号と合わなくなるためです。
 *
 * ■ Tab キー
 *   プログラムでは字下げをよく使うので、Tab キーで半角スペースを入れます。
 *   ただ、Tab キーは本来「次の部品へ移る」キーです。いつも字下げにしてしまうと、キーボードだけで
 *   操作している人が、この欄から出られなくなります。そこで逃げ道を2つ用意しています。
 *     ・Esc を押した直後の Tab は、ふつうに次の部品へ移る
 *     ・Shift + Tab は、いつも前の部品へ戻る
 */
export function ProgramEditor({
  id,
  label,
  value,
  onChange,
  errorLines,
  highlightLine = null,
  indentWidth = 2,
  gutterTestId,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  errorLines: number[];
  highlightLine?: number | null;
  indentWidth?: number;
  gutterTestId: string;
}) {
  /*
    useRef ＝ 描き直しても消えない「入れ物」。中身を変えても描き直しは起きない。
    ここでは「直前に Esc が押されたか」を覚えておく（画面の表示には関係しないので、useState ではなく useRef）。
  */
  const escapePressed = useRef(false);

  const lineCount = value.split("\n").length;

  /**
   * キーが押されたとき：Tab なら字下げを入れる（Esc の直後を除く）。
   *
   * @param e キーボードのできごと（どのキーか・Shift などを押しているか、が入っている）
   *
   * ・Esc が押されたら、それを覚えておくだけにする（次の Tab を、ふつうの「次の部品へ移る」にするため）
   * ・日本語の変換中（e.nativeEvent.isComposing が true）の Tab は横取りしない。
   *   変換中の Tab は、変換の候補を選ぶのに使うので、ここで字下げにすると、変換ができなくなるため。
   * ・文字を選んでいる状態で Tab を押すと、選んでいた文字は字下げのスペースに置き換わる
   *   （ふつうの文字を打ったときと同じ動き。setRangeText に選んでいる範囲を渡しているため）。
   */
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Escape") {
      escapePressed.current = true;
      return;
    }
    const isPlainTab = e.key === "Tab" && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey;
    /*
      isComposing ＝ 日本語の変換中かどうか。変換中の Tab は、変換の候補を選ぶのに使うので、横取りしない。
    */
    if (isPlainTab && !escapePressed.current && !e.nativeEvent.isComposing) {
      e.preventDefault(); // 次の部品へ移る、というブラウザの動きを止める
      const el = e.currentTarget;
      // setRangeText ＝ 選んでいる範囲を、指定した文字に置き換える。"end" は、入れた文字の後ろにカーソルを置く指定
      el.setRangeText(" ".repeat(indentWidth), el.selectionStart, el.selectionEnd, "end");
      onChange(el.value);
      return;
    }
    // Esc の効き目は、次の1回のキーまで
    escapePressed.current = false;
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-bold">
        {label}
      </label>
      {/* 枠の中に、行番号の列と入力欄を横に並べる。leading-6 ＝ 1行の高さ 24px（行番号と入力欄で同じにする） */}
      <div className="flex rounded-md border border-line bg-paper font-mono text-base leading-6">
        {/*
          行番号。aria-hidden ＝ 読み上げソフトには読ませない（数字が延々と読まれるのを防ぐ）。
          エラーの行は、エラーの文の中にも「◯行目」と書いてあるので、読み上げでも分かります。
          select-none ＝ マウスでなぞっても選ばれない（プログラムをコピーするときに、行番号が混ざらないように）
        */}
        <div
          aria-hidden="true"
          className="shrink-0 select-none rounded-l-md border-r border-line bg-bg py-2 text-right text-sm leading-6 text-sub"
          data-testid={gutterTestId}
        >
          {Array.from({ length: lineCount }, (_, i) => {
            const line = i + 1;
            const isError = errorLines.includes(line);
            const isHighlight = !isError && line === highlightLine;
            return (
              // 印の付いた行は、色を変えるだけでなく、記号（エラーは「×」、対応する行は「▶」）も付ける（色だけで意味を伝えない）
              <div
                key={line}
                data-error-line={isError ? line : undefined}
                data-highlight-line={isHighlight ? line : undefined}
                className={`h-6 px-2 ${isError ? "bg-ng font-bold text-white" : isHighlight ? "bg-sel font-bold text-white" : ""}`}
              >
                {isError ? `×${line}` : isHighlight ? `▶${line}` : line}
              </div>
            );
          })}
        </div>
        <textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => {
            escapePressed.current = false;
          }}
          rows={Math.max(lineCount + 1, 10)}
          maxLength={SOURCE_MAX_LENGTH}
          wrap="off"
          // プログラムなので、入力の自動修正・つづりの確認を止める
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          // 誤りがあるときは、aria-invalid（この欄に誤りがある、と読み上げソフトに伝える属性）を付け、
          // 誤りのある行の番号を、欄の説明に加える（行番号の列は aria-hidden で読ませないため）
          aria-invalid={errorLines.length > 0}
          aria-describedby={errorLines.length > 0 ? `${id}-hint ${id}-errors` : `${id}-hint`}
          // min-w-0 ＝ 長い行があっても、欄が枠の外へ広がらない（スマホ幅で横にはみ出さないように）
          className="block min-w-0 flex-1 resize-none overflow-x-auto whitespace-pre rounded-r-md bg-paper px-2 py-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
        />
      </div>
      {errorLines.length > 0 && (
        // sr-only ＝ 画面には出さず、読み上げソフトにだけ読ませる（目で見る人には、行番号の列の「×」で伝わっている）
        <p id={`${id}-errors`} className="sr-only">
          誤りのある行：{errorLines.map((n) => `${n}行目`).join("、")}
        </p>
      )}
      <p id={`${id}-hint`} className="mt-2 text-sm text-sub">
        Tab キーで、字下げ（半角スペース{indentWidth}つ）が入ります。キーボードでこの欄から出たいときは、Esc を押してから Tab
        を押すと、次の部品へ移れます（Shift + Tab で前へ戻れます）。
      </p>
    </div>
  );
}
