/*
  ================================================================
  InlineText：問題文・解説の文を、太字と空欄の枠つきで表示する部品
  ================================================================
  文の中の **ことば** を太字に、{{ア}} を四角い枠の「ア」にします（読み分けは packages/joho1-core/src/inline.ts）。

  ■ 安全のために
    文字は、すべて React に書き出してもらいます（{text} のように書くと、< や > は自動で無害な文字になる）。
    HTML の文字列を流し込む dangerouslySetInnerHTML は使いません。
  "use client" を付けていないので、サーバー側の部品からも、ブラウザ側の部品からも使えます。
*/

import { parseInline } from "@study-shiken/joho1-core/inline";

/**
 * 空欄の枠（本番の問題冊子と同じく、四角の中に記号を出す）。
 *
 * @param props.id 空欄の記号（ア など）
 */
export function BlankBox({ id }: { id: string }) {
  return (
    <span
      className="mx-0.5 inline-flex min-w-[1.9em] items-center justify-center border-2 border-ink bg-paper px-1 align-baseline font-bold leading-snug text-ink"
      // 読み上げソフトには「空欄 ア」と読ませる（枠の線は読めないため）
      aria-label={`空欄 ${id}`}
      role="img"
    >
      {id}
    </span>
  );
}

/**
 * 文を表示する。
 *
 * @param props.text 文（** と {{ア}} が使える）
 */
export function InlineText({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((part, i) =>
        part.kind === "blank" ? (
          <BlankBox key={i} id={part.id} />
        ) : part.kind === "bold" ? (
          <strong key={i} className="font-bold">
            {part.text}
          </strong>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}
