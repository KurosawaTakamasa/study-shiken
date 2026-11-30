/*
  ================================================================
  1問ずつの記録を、ブラウザの localStorage から読み書きする（画面の部品から使う）
  ================================================================
  記録の形と確かめ方は record.ts にあります。ここは、ブラウザの保存場所とのやりとりだけです。
  情報Ⅰ・生物のアプリが、それぞれのキーの名前で createSingleStore を1回呼び、できたものを画面の部品から使います。

  ■ localStorage
    ブラウザが、サイトごとに用意している小さな保存場所。ここに入れたものはサーバーには送られません。
    プライベートブラウズなどでは使えない（読み書きでエラーになる）ことがあるので、読み書きは必ず try/catch で包み、
    使えなくても画面が壊れないようにします。記録が残せなくても、問題を解くことはできます。

  ■ useSyncExternalStore
    React の外にある値（ここでは localStorage）を、画面の部品から読むための React のフック。
    値が変わったと知らせると（subscribe に渡した関数を呼ぶと）、読み直して画面を描き直してくれます。
    サーバーで HTML を作るときには localStorage がないので、getServerSnapshot で undefined（まだ読んでいない）を返します。
    そのあとブラウザで本当の記録を読んで描き直すので、サーバーとブラウザの表示の食い違い（ハイドレーションのエラー）が起きません。
    （情報Ⅰの回の記録 apps/joho1/src/lib/use-guest-records.ts と同じしくみです。）
*/

import { useMemo, useSyncExternalStore } from "react";

import { addAttempt, parseAttempts, type SingleAttempt } from "./record";

/** createSingleStore が返すもの */
export type SingleStore = {
  /** localStorage のキーの名前 */
  key: string;
  /** 記録を読むフック（attempts は古い順。ready はブラウザで読み終えたか） */
  useAttempts: () => { attempts: SingleAttempt[]; ready: boolean };
  /** 今の記録をすぐに読む（「開始する」を押したときなど、フックの外で読むため） */
  read: () => SingleAttempt[];
  /** 記録を1件足す（保存できたら true） */
  append: (attempt: SingleAttempt) => boolean;
  /** 記録をすべて消す（消せたら true） */
  clear: () => boolean;
};

/**
 * 1問ずつの記録の読み書きの道具一式を作る。
 *
 * @param key localStorage のキーの名前（版つき。例 "joho1.single-record.v1"）
 * @returns 読み書きの道具（SingleStore）
 */
export function createSingleStore(key: string): SingleStore {
  /** 記録が変わったことを、同じタブの中の部品に知らせるための出来事の名前 */
  const changed = `${key}:changed`;

  /**
   * 記録が変わったら呼んでほしい関数を登録する。
   * storage ＝ ほかのタブで localStorage が変わったときに、ブラウザが起こす出来事。
   *
   * @param onChange 変わったときに呼ぶ関数
   * @returns 登録をやめる関数
   */
  function subscribe(onChange: () => void): () => void {
    window.addEventListener("storage", onChange);
    window.addEventListener(changed, onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener(changed, onChange);
    };
  }

  /** 今の記録（localStorage の文字のまま。文字なら、中身が同じときに同じ値になるので、余計に描き直さない） */
  function getSnapshot(): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null; // localStorage が使えないブラウザ（プライベートブラウズなど）
    }
  }

  function useAttempts() {
    const raw = useSyncExternalStore(subscribe, getSnapshot, () => undefined);
    const attempts = useMemo(() => parseAttempts(raw ?? null), [raw]);
    return { attempts, ready: raw !== undefined };
  }

  function read(): SingleAttempt[] {
    return parseAttempts(getSnapshot());
  }

  function append(attempt: SingleAttempt): boolean {
    try {
      window.localStorage.setItem(key, JSON.stringify(addAttempt(read(), attempt)));
      window.dispatchEvent(new Event(changed));
      return true;
    } catch {
      return false; // 保存できない（容量がいっぱい・プライベートブラウズなど）。解くことは続けられる
    }
  }

  function clear(): boolean {
    try {
      window.localStorage.removeItem(key);
      window.dispatchEvent(new Event(changed));
      return true;
    } catch {
      return false;
    }
  }

  return { key, useAttempts, read, append, clear };
}
