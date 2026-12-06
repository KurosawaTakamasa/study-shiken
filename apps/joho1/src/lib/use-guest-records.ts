"use client";
/*
  ================================================================
  ゲストの記録を、ブラウザの localStorage から読み書きする（画面の部品から使う）
  ================================================================
  記録の形と、形の確かめは src/lib/guest-records.ts にあります。ここは、ブラウザの保存場所とのやりとりだけです。

  ■ useSyncExternalStore
    React の外にある値（ここでは localStorage）を、画面の部品から読むためのフック。
    値が変わったと知らせると（subscribe に渡した関数を呼ぶと）、読み直して画面を描き直してくれます。
    サーバーで HTML を作るときには localStorage がないので、getServerSnapshot で「まだ記録なし（null）」とします。
    そのあとブラウザで本当の記録を読んで描き直すので、サーバーとブラウザの表示の食い違い（ハイドレーションのエラー）が起きません。
*/

import { useMemo, useSyncExternalStore } from "react";

import { addRecord, parseRecords, RECORDS_KEY, type GuestRecord } from "@/lib/guest-records";

/** 記録が変わったことを、同じタブの中の部品に知らせるための出来事の名前 */
export const RECORDS_CHANGED = "joho1-records-changed";

/**
 * 記録が変わったら呼んでほしい関数を登録する。
 * storage ＝ ほかのタブで localStorage が変わったときに、ブラウザが起こす出来事。
 *
 * @param onChange 変わったときに呼ぶ関数
 * @returns 登録をやめる関数
 */
function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(RECORDS_CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(RECORDS_CHANGED, onChange);
  };
}

/** 今の記録（localStorage の文字のまま。文字なら、同じ中身のときに同じ値になるので、余計に描き直さない） */
function getSnapshot(): string | null {
  try {
    return window.localStorage.getItem(RECORDS_KEY);
  } catch {
    return null; // localStorage が使えないブラウザ（プライベートブラウズなど）
  }
}

/**
 * 記録を読むフック。
 *
 * @returns 記録の並び（新しい順）と、localStorage を読めたか（サーバーで作った最初の表示では false）
 */
export function useGuestRecords(): { records: GuestRecord[]; ready: boolean } {
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => undefined);
  const records = useMemo(() => parseRecords(raw ?? null), [raw]);
  return { records, ready: raw !== undefined };
}

/**
 * 記録を1件足す。
 *
 * @param rec 足す記録
 * @returns 保存できたか（localStorage が使えないときは false）
 */
export function saveGuestRecord(rec: GuestRecord): boolean {
  try {
    const list = parseRecords(window.localStorage.getItem(RECORDS_KEY));
    window.localStorage.setItem(RECORDS_KEY, JSON.stringify(addRecord(list, rec)));
    window.dispatchEvent(new Event(RECORDS_CHANGED));
    return true;
  } catch {
    return false;
  }
}

/**
 * 記録をすべて消す。
 *
 * @returns 消せたか
 */
export function clearGuestRecords(): boolean {
  try {
    window.localStorage.removeItem(RECORDS_KEY);
    window.dispatchEvent(new Event(RECORDS_CHANGED));
    return true;
  } catch {
    return false;
  }
}
