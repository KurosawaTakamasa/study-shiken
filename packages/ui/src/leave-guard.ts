/*
  ================================================================
  「解いている途中」を知らせるしくみ（ページを離れる前の確認。2026-11-30）
  ================================================================
  模擬試験・練習・1問ずつ・用語のクイズなどを解いている途中に、ページを読み込み直すと、
  画面の中だけに持っている答え（state）が消えてしまいます。そこで、解いている途中の画面は
  useLeaveGuard(true, 説明の文) を呼んで「今は途中です」という印を立てます。

  この印を見るのは、次の2つです。
    1. 画面の上で下へ引っぱって更新する部品（PullToRefresh.tsx）
         印が立っていれば、すぐに読み込み直さず、画面の中の確認ダイアログに「説明の文」を出して聞く。
    2. ブラウザの「再読み込み」ボタン・タブを閉じる操作（beforeunload）
         beforeunload ＝ ページを離れる直前にブラウザが出す合図。preventDefault すると、ブラウザが確認の画面を出します。
         （確認の文章はブラウザが決めたものになり、こちらでは変えられません。
           また、iPhone の Safari は beforeunload の確認を出さないので、iPhone では 1. の確認だけが頼りです）

  ■ 印はモジュールの変数に持つ
    「モジュールの変数」＝ このファイルの一番外側に書いた変数。同じアプリの中では、どの部品から読んでも同じ1つの値になります。
    React の state（画面ごとの値）にしないのは、レイアウトに置いた PullToRefresh と、ページの中の解答画面とが、
    親子の関係で値を受け渡しできない（間にたくさんの部品がある）ためです。
    同じ値を <html data-leave-guard="on"> にも書いておきます。開発者ツールや E2E テストで、今の状態を目で確かめられるようにするためです。

  ■ 印は「だれが立てたか」ごとに持つ
    同じ画面に、印を立てる部品が2つあることもあり得ます（例：解答画面と、その中の別の部品）。
    1つが外したときに、もう1つの印まで消えないよう、部品ごとに別のキー（Symbol ＝ 必ずほかと違う値）で覚えます。
*/

import { useEffect } from "react";

/** 立っている印（キー：印を立てた部品ごとの Symbol、値：確認ダイアログに出す説明の文） */
const guards = new Map<symbol, string>();

/**
 * 「確認なしで読み込み直す」途中かどうか。
 * 引っぱって更新の確認ダイアログで「更新する」を選んだあと、location.reload() で beforeunload がもう一度走り、
 * ブラウザの確認まで重ねて出てしまわないように、この間だけ beforeunload の確認を止めます。
 */
let bypassing = false;

/** <html> の data-leave-guard 属性を、今の印の有無に合わせる */
function syncDataset(): void {
  if (typeof document === "undefined") return;
  if (guards.size > 0) document.documentElement.dataset.leaveGuard = "on";
  else delete document.documentElement.dataset.leaveGuard;
}

/**
 * 今、解いている途中の印が立っているか。
 *
 * @returns 1つでも立っていれば true
 */
export function isLeaveGuarded(): boolean {
  return guards.size > 0;
}

/**
 * 確認ダイアログに出す説明の文（最後に印を立てた部品のもの）。
 *
 * @returns 説明の文。印がなければ null
 */
export function leaveGuardMessage(): string | null {
  let last: string | null = null;
  // Map は入れた順に並ぶので、最後の値が「いちばん新しく立てた印」になる
  for (const message of guards.values()) last = message;
  return last;
}

/**
 * ブラウザの確認を出さずに、今のページを読み込み直す。
 * 画面の中の確認ダイアログで、利用者がすでに「更新する」を選んだときに使います（二重に聞かないため）。
 */
export function reloadWithoutLeavePrompt(): void {
  bypassing = true;
  window.location.reload();
}

/**
 * beforeunload の合図を受けたときの処理（全部の印で共通の1つ）。
 *
 * @param e ブラウザから届く合図
 */
function onBeforeUnload(e: BeforeUnloadEvent): void {
  if (bypassing || guards.size === 0) return;
  e.preventDefault();
  e.returnValue = ""; // 古いブラウザ向けの書き方（これがないと確認を出さないブラウザがある）
}

/**
 * 解いている途中の印を立てる・外すフック（フック ＝ use で始まる、部品の中で呼ぶ React の関数）。
 * active が true の間だけ印を立て、beforeunload の確認も出します。false になる・部品が消えると、印を外します。
 *
 * @param active 今、解いている途中か
 * @param message 引っぱって更新の確認ダイアログに出す説明の文（何が消えるか・続きから再開できるか）
 */
export function useLeaveGuard(active: boolean, message: string): void {
  /*
    useEffect ＝ 画面を描いたあとに動かす処理。返した関数（後片付け）は、active・message が変わる直前と、
    部品が消えるときに呼ばれるので、そこで印を外します。こうすると「外し忘れ」が起きません。
  */
  useEffect(() => {
    if (!active) return;
    const key = Symbol("leave-guard");
    guards.set(key, message);
    syncDataset();
    // 印が1つ目のときだけ、beforeunload の合図を受け取り始める（同じ関数を2回足しても1回分になるので、そのまま足してよい）
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      guards.delete(key);
      syncDataset();
      if (guards.size === 0) window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [active, message]);
}
