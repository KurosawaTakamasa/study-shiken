"use client";

/*
  ================================================================
  GuestDataMigration：ゲストの記録を、古い住所から新しい住所へ写す部品（2026-12-21。docs/spec/23-path-migration.md の PM-4）
  ================================================================
  基本情報（/fe）・情報Ⅰ（/joho1）・生物（/bio）のレイアウト（layout.tsx）に1つずつ置きます。画面には何も出しません。
  新しい住所（https://study-shiken.com/fe/…）を初めて開いたときに、古い住所（https://fe.study-shiken.com）の
  localStorage にある記録を、新しい住所の localStorage に写します。

  しくみの中身（どの鍵を・どう確かめ・いつあきらめるか）は guest-migration.ts の先頭に書いています。
  この部品は、ブラウザの道具（iframe・message・localStorage・location）をつないで、それを1回動かすだけです。

  "use client" ＝ この部品はブラウザで動く（localStorage・window はブラウザにしかないため）。
*/

import { useEffect } from "react";

import { BASE_PATH } from "./base-path";
import { startGuestMigration } from "./guest-migration";

/**
 * ゲストの記録の引き継ぎを、ページを開いたときに1回だけ動かす（画面には何も出さない）。
 * 本番の study-shiken.com で、住所の頭が /fe・/joho1・/bio のときだけ動き、ほかでは何もしない。
 */
export function GuestDataMigration(): null {
  /*
    useEffect ＝ 画面が表示されたあとに、ブラウザで動かす処理を書く場所（React のしくみ）。
    第2引数の [] は「最初の1回だけ」。返した関数は、部品が消えるときに呼ばれる（枠を外し、待つのをやめる）。
  */
  useEffect(
    () =>
      startGuestMigration({
        basePath: BASE_PATH,
        origin: window.location.origin,
        storage: () => window.localStorage,
        openFrame: (src) => {
          /*
            見えない枠（iframe）を作る。display: none でも中のページは読み込まれ、スクリプトも動く。
            aria-hidden・tabIndex -1 … 画面の読み上げやキーボードの移動で、この枠に入らないようにする。
            sandbox は付けない。付けると枠の中のページが「どこでもない住所」扱いになり、古い住所の localStorage を読めなくなるため
            （中身は、自分たちの転送用の Worker が返す小さなページだけ。apps/redirect/src/migrate.ts）。
          */
          const frame = document.createElement("iframe");
          frame.src = src;
          frame.title = "記録の引き継ぎ";
          frame.style.display = "none";
          frame.setAttribute("aria-hidden", "true");
          frame.tabIndex = -1;
          document.body.appendChild(frame);
          return { contentWindow: frame.contentWindow, remove: () => frame.remove() };
        },
        addMessageListener: (fn) => window.addEventListener("message", fn),
        removeMessageListener: (fn) => window.removeEventListener("message", fn),
        setTimer: (fn, ms) => window.setTimeout(fn, ms),
        clearTimer: (id) => window.clearTimeout(id as number),
        reload: () => window.location.reload(),
      }),
    [],
  );

  return null;
}
