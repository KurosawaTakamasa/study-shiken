"use client";
/*
  ================================================================
  用語の覚え具合を、ブラウザの localStorage から読み書きする（画面の部品から使う）
  ================================================================
  形と、形の確かめは src/lib/word-progress.ts にあります。ここは、ブラウザの保存場所とのやりとりだけです。
  しくみは記録のフック（src/lib/use-guest-records.ts）と同じで、useSyncExternalStore を使います
  （サーバーで作る最初の表示では「まだ読んでいない」とし、ブラウザで読み直す。ハイドレーションのずれを防ぐため）。

  localStorage は、プライベートブラウズなどで使えないことがあるので、読み書きは必ず try/catch で包みます。
  使えないときは、記録を残さずに覚える練習だけができます（画面にそう出す）。
*/

import { useMemo, useSyncExternalStore } from "react";

import { applyReview, localToday, type ReviewResult } from "@study-shiken/joho1-core/word-review";

import { parseProgress, setProgress, WORD_PROGRESS_KEY, type ProgressMap } from "@/lib/word-progress";

/** 覚え具合が変わったことを、同じタブの中の部品に知らせるための出来事の名前 */
export const WORD_PROGRESS_CHANGED = "joho1-word-progress-changed";

/*
  ここでは用語のデータ（WORDS）を読み込みません。読み込むと、このフックを使うすべてのページに、
  150語ぶんのデータが JavaScript として入ってしまい、ページが重くなるためです（表示の速さのため）。
  なくなった用語の記録が残っていても、画面は今ある用語だけを数えるので、困ることはありません。
*/

/**
 * 覚え具合が変わったら呼んでほしい関数を登録する（storage ＝ ほかのタブで localStorage が変わったときの出来事）。
 *
 * @param onChange 変わったときに呼ぶ関数
 * @returns 登録をやめる関数
 */
function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(WORD_PROGRESS_CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(WORD_PROGRESS_CHANGED, onChange);
  };
}

/** 今の覚え具合（localStorage の文字のまま。使えないブラウザでは null） */
function getSnapshot(): string | null {
  try {
    return window.localStorage.getItem(WORD_PROGRESS_KEY);
  } catch {
    return null;
  }
}

/**
 * 覚え具合を読むフック。
 *
 * @returns progress ＝ slug → 覚え具合、ready ＝ ブラウザで読み終えたか（サーバーで作った最初の表示では false）
 */
export function useWordProgress(): { progress: ProgressMap; ready: boolean } {
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => undefined);
  const progress = useMemo(() => parseProgress(raw ?? null), [raw]);
  return { progress, ready: raw !== undefined };
}

/**
 * 1つの用語の答え（覚えた／まだ）を記録する。
 *
 * @param slug 用語の slug
 * @param result 答え
 * @returns 端末に残せたら true（localStorage が使えないブラウザでは false）
 */
export function recordWordReview(slug: string, result: ReviewResult): boolean {
  try {
    const now = parseProgress(window.localStorage.getItem(WORD_PROGRESS_KEY));
    const next = setProgress(now, slug, applyReview(now[slug], result, localToday()));
    window.localStorage.setItem(WORD_PROGRESS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(WORD_PROGRESS_CHANGED));
    return true;
  } catch {
    return false; // 使えない・いっぱい（容量の上限）のときは、残さずに続ける
  }
}

/**
 * 用語の覚え具合をすべて消す（「記録を消す」ボタン）。
 *
 * @returns 消せたら true
 */
export function clearWordProgress(): boolean {
  try {
    window.localStorage.removeItem(WORD_PROGRESS_KEY);
    window.dispatchEvent(new Event(WORD_PROGRESS_CHANGED));
    return true;
  } catch {
    return false;
  }
}
