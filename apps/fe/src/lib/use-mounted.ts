/*
  ================================================================
  useMounted：「ブラウザで表示が始まったか」を知るためのフック
  ================================================================
  フック（hook）＝ use で始まる、React の部品の中で使う特別な関数のことです。

  Next.js は、最初の HTML をサーバーで作り、そのあとブラウザで同じ部品を動かし直します
  （これを「ハイドレーション」と言います）。サーバーには localStorage がないので、
  localStorage の値によって表示を変える部品は、サーバーとブラウザで表示が食い違い、エラーになります。

  そこで、「サーバーと、ブラウザでの最初の表示」では false、
  「ブラウザで表示が始まったあと」は true を返すこのフックを使い、
  true になってから localStorage を読むようにします。

  useSyncExternalStore ＝ React の外にある値（ここでは「ブラウザかどうか」）を、部品から読むためのフックです。
  3つめの引数（getServerSnapshot）が、サーバーとハイドレーションのときに使われる値になります。
*/

import { useSyncExternalStore } from "react";

/** 値が変わることはないので、変化を知らせるしくみ（subscribe）は何もしない */
const subscribe = () => () => {};

/**
 * ブラウザで表示が始まっていれば true を返す。
 *
 * @returns サーバーとハイドレーションの間は false、そのあとは true
 */
export function useMounted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true, //  ブラウザで使う値
    () => false, // サーバー・ハイドレーションで使う値
  );
}
