"use client";
/*
  ================================================================
  TabFromQuery：URL の ?tab=python を読んで、「Python から訳す」のタブを開く
  ================================================================
  URL に ?tab=python を付けたリンク（/playground?tab=python）から来た人に、
  はじめから翻訳のタブを見せるための、表示を持たない小さな部品です（2026-11-15 開発者の希望）。

  ■ なぜ別の部品にして <Suspense> で囲むのか
    URL の ?〜 の部分（クエリ）を読む useSearchParams は、ビルドのときには値が分かりません。
    Next.js 16 では、これを使う部品を <Suspense> で囲まないと、ビルドが止まります
    （node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md）。
    画面全体（PlaygroundScreen）で使うと、画面全体がブラウザで動き出すまで表示されなくなるので、
    クエリを読むところだけをこの部品に分け、呼ぶ側で <Suspense fallback={null}> で囲みます。
    こうすると、画面はふつうどおりすぐ表示され、この部品だけがあとから動きます。
*/

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

/**
 * URL が ?tab=python のとき、onPython を呼ぶ（画面には何も出さない）。
 *
 * @param props.onPython 「Python から訳す」のタブを開く関数
 * @returns null（表示するものはない）
 */
export function TabFromQuery({ onPython }: { onPython: () => void }) {
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab");

  /*
    useEffect ＝ 表示のあとに動かす処理。tab の値が変わったとき（同じページでヘッダーのリンクを押したときなど）にも動く。
    「python」以外の値は無視する（知らない値で画面がおかしくならないように）。
  */
  useEffect(() => {
    if (tab === "python") onPython();
  }, [tab, onPython]);

  return null;
}
