/*
  ================================================================
  試験ごとの受験日（2026-12-14 開発者の依頼「マイページで試験日の管理ができるようにして」）
  ================================================================
  決めたこと（2026-12-14 開発者の回答）：「試験ごとに登録」。
    入口のマイページで、試験ごとに受験日を入れる・消す。「あと○日」を近い順に出し、ホームにもいちばん近い日を出す。

  ■ 表（apps/api/migrations/0005_exam_date.sql の ExamDate）
    1人・1試験につき1行（主キー (userId, exam)）。

  ■ 基本情報のサイトの「受験日」（UserSettings.examDate）との関係
    基本情報のサイトは、前から受験日を1つだけ UserSettings.examDate に覚えています（基本情報のマイページで入れる）。
    入口と基本情報のサイトで値が食い違わないように、API で次のように扱います（apps/api/src/routes/exam-dates.ts）。
      読む … 基本情報（fe）の行が ExamDate になければ、UserSettings.examDate を使う
      書く … 入口で基本情報の受験日を保存・削除したら、UserSettings.examDate にも同じ値を書く

  ■ 置き場所
    API と画面（apps/portal）の両方が使うので、ここ（shared）に置きます。どれも純粋な関数です。
*/

import { addDays } from "./date";
import type { PortalExamId } from "./portal-overview";

/** 受験日1件 */
export type ExamDateEntry = {
  /** 試験の ID */
  exam: PortalExamId;
  /** 受験日（"YYYY-MM-DD"。日本の日付） */
  date: string;
};

/**
 * 今日から受験日まで、あと何日か（今日なら 0）。
 * 日付の文字（"YYYY-MM-DD"）を UTC の 0 時として数えるので、時刻の地域（タイムゾーン）で1日ずれることはありません。
 *
 * @param date 受験日（"YYYY-MM-DD"）
 * @param today 今日（"YYYY-MM-DD"。日本の日付。shared/date.ts の jstDate で作る）
 * @returns あと何日か（過ぎていれば負の数）
 */
export function daysUntil(date: string, today: string): number {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

/**
 * 今日より前の受験日を外し、近い順に並べる（元の配列は変えない）。
 * 過ぎた受験日は、表には残っていても画面には出しません（入れ直してもらうため。勝手には消さない）。
 *
 * @param entries 受験日の一覧
 * @param today 今日（"YYYY-MM-DD"）
 * @returns 今日以降の受験日（近い順）
 */
export function upcomingExamDates(entries: readonly ExamDateEntry[], today: string): ExamDateEntry[] {
  return entries.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * 「あと○日」の文（今日なら「今日」、明日なら「あした」）。
 *
 * @param date 受験日
 * @param today 今日
 */
export function countdownText(date: string, today: string): string {
  const n = daysUntil(date, today);
  if (n <= 0) return "今日";
  if (n === 1) return "あした";
  return `あと${n}日`;
}

/**
 * 受験日を「1月10日（日）」の形にする（年が今日と違えば「2027年1月10日（日）」）。
 *
 * @param date 受験日（"YYYY-MM-DD"）
 * @param today 今日（"YYYY-MM-DD"）
 */
export function formatExamDate(date: string, today: string): string {
  const [y, m, d] = date.split("-").map(Number);
  // 曜日は UTC の 0 時として数える（日付の文字をそのまま使うので、地域でずれない）
  const week = "日月火水木金土"[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const year = date.slice(0, 4) === today.slice(0, 4) ? "" : `${y}年`;
  return `${year}${m}月${d}日（${week}）`;
}

/** 日付の入力欄で選べる、いちばん遅い日（今日から2年。shared/my-stats.ts の EXAM_DATE_MAX_DAYS と同じ） */
export function examDateMax(today: string): string {
  return addDays(today, 2 * 365);
}
