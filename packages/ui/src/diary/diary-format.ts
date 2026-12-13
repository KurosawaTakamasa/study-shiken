/*
  ================================================================
  学習日記（M15）の画面で使う、日付・月の書き方と計算
  ================================================================
  マイページの「学習日記」の欄（このフォルダ packages/ui/src/diary/ の部品）で使う、小さな純粋な関数をまとめています。
  純粋な関数（同じ入力なら必ず同じ結果を返し、外の世界を変えない関数）にしておくと、
  画面を動かさなくても、Vitest の単体テスト（diary-format.test.ts）で答えを確かめられます。

  入力の検査や日付の範囲など、サーバー（API）と同じ決まりで動かす必要があるものは
  apps/fe/shared/study-diary.ts にあります。ここに置くのは「画面に出す文字」と「カレンダーの月の移動」だけです。

  日付はどれも "YYYY-MM-DD"（日本の日付）、月は "YYYY-MM" の文字で受け取ります。
  文字のまま扱うのは、Date に直すと、ブラウザの時差によって日付が1日ずれることがあるためです。
*/

import { jaWeekday } from "../../../../apps/fe/shared/study-diary";

/**
 * 日付を「11月21日（土）」の形にする（見出しやボタンの読み上げに使う）。
 *
 * @param date "YYYY-MM-DD"
 * @returns 例："11月21日（土）"
 */
export function jaDateLabel(date: string): string {
  // Number("05") は 5 になるので、「05月」ではなく「5月」と出せる
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  return `${month}月${day}日（${jaWeekday(date)}）`;
}

/**
 * 月を「2026年11月」の形にする（カレンダーの見出しに使う）。
 *
 * @param month "YYYY-MM"
 * @returns 例："2026年11月"
 */
export function jaMonthLabel(month: string): string {
  return `${month.slice(0, 4)}年${Number(month.slice(5, 7))}月`;
}

/**
 * 月を前後に動かす（カレンダーの「前の月」「次の月」に使う）。
 * 1月の前は前の年の12月、12月の次は次の年の1月になります。
 *
 * @param month "YYYY-MM"
 * @param delta 動かす月の数（前の月なら -1、次の月なら 1）
 * @returns 動かしたあとの月 "YYYY-MM"
 */
export function addMonths(month: string, delta: number): string {
  // 「西暦×12＋(月−1)」の通し番号にすると、足し算だけで年をまたげる
  const index = Number(month.slice(0, 4)) * 12 + (Number(month.slice(5, 7)) - 1) + delta;
  const year = Math.floor(index / 12);
  const m = (index % 12) + 1;
  // padStart(2, "0") ＝ 1けたの月の前に 0 を付けて、"2026-03" のように2けたにそろえる
  return `${year}-${String(m).padStart(2, "0")}`;
}

/**
 * 勉強した時間（分）を「1時間30分」の形にする。60分未満は「45分」。
 *
 * @param minutes 分（0〜1440）
 * @returns 例：90 → "1時間30分"、60 → "1時間"、0 → "0分"
 */
export function minutesLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}分`;
  return m === 0 ? `${h}時間` : `${h}時間${m}分`;
}
