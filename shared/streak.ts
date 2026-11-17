/*
  ================================================================
  連続学習日数（ストリーク）の計算（M11。docs/spec/03-features.md 6章）
  ================================================================
  「○日連続で勉強しています」を数えるための、純粋な関数（同じ入力なら必ず同じ結果を返し、
  DB や画面に触れない関数）をまとめたファイルです。
  解答を保存する Lambda（submitAttempt・submitSingle）と、表示する画面の両方から使います。
  ストリーク（streak）＝ 英語で「連続」「連勝」の意味。学習アプリでよく使われる言葉です。

  ■ 数え方（仕様のとおり）
    - 1日（日本の日付。Asia/Tokyo）に1問以上解いたら「学習した日」
    - 前の日にも学習していれば +1。同じ日に何回解いても増えない
    - 1日でも空いたら、次に解いた日を 1 日目として数え直す
    - 最長記録（longestStreak）は、いちばん長かった連続日数を覚えておく

  ■ なぜ「表示用の計算」が別にあるのか
    DB の currentStreak は「最後に解いたとき」の値です。解かない日が続いても、だれも書き換えません
    （毎晩すべての人の値を 0 に戻す処理を動かすのは、費用と手間がかかるため）。
    そこで画面に出すときに、最後に学習した日（lastStudyDate）と今日を比べて、
    途切れていれば 0 と表示します（displayStreak）。

  日付はすべて shared/date.ts の関数で、日本の日付（"YYYY-MM-DD"）として扱います。
*/

import { addDays } from "./date";

/** DB（UserStats）に保存している、連続学習日数の値 */
export type StreakState = {
  /** 最後に学習した日までの連続日数 */
  currentStreak: number;
  /** これまでの最長の連続日数 */
  longestStreak: number;
  /** 最後に学習した日（日本の日付 "YYYY-MM-DD"）。まだ1問も解いていなければ null */
  lastStudyDate: string | null;
};

/** まだ1問も解いていない人の値 */
export const EMPTY_STREAK: StreakState = { currentStreak: 0, longestStreak: 0, lastStudyDate: null };

/**
 * 今日、問題を解いたあとの値を求める（Lambda が解答を保存したときに使う）。
 *
 * @param prev 今 DB にある値（まだなければ null）
 * @param today 今日の日本の日付 "YYYY-MM-DD"（shared/date.ts の jstDate で求める）
 * @returns 新しい値。今日すでに学習済みなら prev と同じ値（書き込む必要はない）
 */
export function nextStreak(prev: StreakState | null, today: string): StreakState {
  const p = prev ?? EMPTY_STREAK;

  // 今日すでに解いている → 同じ日に何回解いても増やさない
  if (p.lastStudyDate === today) return p;

  // 最後に解いたのが昨日 → 連続が続いているので +1。それ以外（初めて・2日以上空いた）→ 1日目から
  const continued = p.lastStudyDate !== null && addDays(p.lastStudyDate, 1) === today;
  const current = continued ? p.currentStreak + 1 : 1;

  return {
    currentStreak: current,
    // Math.max ＝ 大きいほうを選ぶ。今の連続が最長記録を超えたら、記録を更新する
    longestStreak: Math.max(p.longestStreak, current),
    lastStudyDate: today,
  };
}

/** 画面に出すための値（displayStreak の戻り値） */
export type StreakView = {
  /** 今の連続日数（途切れていれば 0） */
  current: number;
  /** 最長記録 */
  longest: number;
  /** 今日すでに学習したか */
  studiedToday: boolean;
  /** 今日1問解いたら何日連続になるか（今日すでに学習済みなら current と同じ） */
  ifStudyToday: number;
};

/**
 * DB の値を、画面に出す形にする。
 * 解かない日が続いても DB の値は変わらないので、ここで「途切れていないか」を確かめます（ファイル先頭の説明）。
 *
 * @param state DB にある値（まだなければ null）
 * @param today 今日の日本の日付 "YYYY-MM-DD"
 * @returns 画面に出す値
 */
export function displayStreak(state: StreakState | null, today: string): StreakView {
  const s = state ?? EMPTY_STREAK;
  const studiedToday = s.lastStudyDate === today;
  // 最後に学習したのが昨日なら、まだ途切れていない（今日解けば続く）
  const studiedYesterday = s.lastStudyDate !== null && addDays(s.lastStudyDate, 1) === today;
  const current = studiedToday || studiedYesterday ? s.currentStreak : 0;

  return {
    current,
    longest: s.longestStreak,
    studiedToday,
    ifStudyToday: studiedToday ? current : current + 1,
  };
}
