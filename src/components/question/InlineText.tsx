/*
  ================================================================
  InlineText：問題文の1つの文字列を表示する部品
  ================================================================
  文字列の中の {{a}}（空欄）と **語句**（太字）を、枠や太字にして表示します。
  分け方は src/lib/inline-text.ts の parseInline が担当し、この部品は見た目だけを担当します。

  安全のため：
    文字は React の {…} で表示しているので、「<b>」のような文字が混ざっていても
    HTML として解釈されず、文字のまま表示されます（dangerouslySetInnerHTML は使わない）。

  この部品は状態（useState など）もクリックなどの操作も持たないので、
  "use client" を付けない「サーバーコンポーネント」として書いています。
  ただし、クライアントコンポーネントの中から使われた場合は、そのままブラウザ側でも動きます。
*/

import { Fragment } from "react";

import { parseInline, type InlineSegment } from "@/lib/inline-text";

import styles from "./question.module.css";

/**
 * 問題文の文字列を、空欄の枠・太字つきで表示する。
 *
 * @param props.text 表示する文字列（{{a}} や **語句** を含んでよい）
 */
export function InlineText({ text }: { text: string }) {
  return <Segments segments={parseInline(text)} />;
}

/** 部品の配列を順に表示する（太字の中身を表示するために、自分自身を呼び出す） */
function Segments({ segments }: { segments: InlineSegment[] }) {
  /*
    map で配列の要素を1つずつ画面の部品に変えます。
    React では、配列から作った部品に key（並びの中で各要素を見分ける目印）が必要です。
    ここでは並びが変わらないので、番号（i）を key にしています。
  */
  return segments.map((s, i) => {
    switch (s.kind) {
      case "text":
        return <Fragment key={i}>{s.text}</Fragment>;
      case "blank":
        return (
          <span key={i} className={styles.blank} data-blank={s.label}>
            {s.label}
          </span>
        );
      case "bold":
        return (
          <b key={i}>
            <Segments segments={s.children} />
          </b>
        );
    }
  });
}
