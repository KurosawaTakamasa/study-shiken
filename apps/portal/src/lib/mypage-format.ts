/*
  ================================================================
  入口のマイページの表示用の文を作る関数（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  API の操作 getPortalOverview が返す数（PortalOverview）を、画面に出す文に直します。
  画面の部品（src/components/mypage/ExamOverviewCard.tsx）から分けて「純粋な関数」（同じ値を渡せば、いつも同じ答えを返す関数）
  にしているのは、単体テスト（mypage-format.test.ts）で、文の作り方を確かめやすくするためです。

  ■ 合格の目安までの距離（開発者の決定 2026-11-29）
    基本情報 … 最近の模擬試験の得点（1問50点・1000点満点）と、合格ライン 600点の差。「あと○点」。
    AWS AI  … 最近の模擬試験の正答率と、このサイトの目安 70% の差。「あと○%」。
               本番の 700/1000 はスケールスコア（問題の難しさなどで点を調整した点数）で、計算方法が公開されていないため、
               正答率での「このサイトの目安」として示し、そのことを注記します。
    情報処理安全確保支援士（SC。2026-12-05）… 最近の模擬試験の正答率と、このサイトの目安 60% の差。
               本番の科目A-2 は100点満点で60点が基準点なので、AWS の「スケールスコア」の注記ではなく、SC の注記を出します。
    目安を上回っていれば「目安を超えています」、ちょうど同じなら「目安に届いています」。
*/

import type { PortalExamId, PortalExamOverview } from "../../../fe/shared/portal-overview";

import { EXAMS, type ExamEntry } from "./exams";

/** 合格の目安の、画面に出す文 */
export type PassView = {
  /** 今の値の名前（例：「最近の模擬試験の得点」） */
  valueLabel: string;
  /** 今の値（例：「540点」） */
  valueText: string;
  /** 目安の名前と値（例：「合格ライン 600点」） */
  targetText: string;
  /** 距離（例：「あと60点」「目安を超えています」） */
  distanceText: string;
  /** 目安に届いているか（届いていれば、色と記号を変える） */
  reached: boolean;
  /** 注記（AWS AI だけ。なければ null） */
  note: string | null;
};

/** 情報処理安全確保支援士（SC）の目安についての注記（docs/research/sc/official-facts.md 2章の合格基準） */
export const SC_PASS_NOTE = "本番の科目A-2 は100点満点で60点以上が基準点です。このサイトでは、正答率 60% を目安にしています。";

/** AWS AI の目安についての注記（開発者の決定どおりの文） */
export const AIF_PASS_NOTE =
  "本番の 700/1000 はスケールスコアで、計算方法が公開されていないため、このサイトでは正答率の目安で示しています。";

/**
 * 合格の目安までの距離を、画面に出す文にする。
 *
 * @param exam 試験の ID
 * @param pass API が返した値（模擬試験をまだ受けていなければ null）
 * @returns 画面に出す文。模擬試験をまだ受けていなければ null
 */
export function passView(exam: PortalExamId, pass: PortalExamOverview["pass"]): PassView | null {
  if (!pass) return null;
  const isFe = exam === "fe";
  const diff = pass.target - pass.value;
  return {
    valueLabel: isFe ? "最近の模擬試験の得点" : "最近の模擬試験の正答率",
    valueText: `${pass.value}${pass.unit}`,
    targetText: isFe ? `合格ライン ${pass.target}${pass.unit}` : `このサイトの目安 ${pass.target}${pass.unit}`,
    distanceText: diff > 0 ? `あと${diff}${pass.unit}` : diff === 0 ? "目安に届いています" : "目安を超えています",
    reached: diff <= 0,
    note: isFe ? null : exam === "sc" ? SC_PASS_NOTE : AIF_PASS_NOTE,
  };
}

/**
 * ISO 形式の日時を、日本の日付「2026年11月29日」にする。
 * サーバーの時刻は UTC（イギリスの時刻）で記録しているので、日本の時刻（Asia/Tokyo）に直してから日付にします。
 * そうしないと、夜9時より前（日本の朝9時前）に解いた日が、前の日に見えてしまうためです。
 *
 * @param iso ISO 形式の日時（なければ null）
 * @returns 日付の文。null なら「まだありません」
 */
export function formatStudyDate(iso: string | null): string {
  if (!iso) return "まだありません";
  return new Date(iso).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "long", day: "numeric" });
}

/**
 * 試験の ID から、入口の試験の一覧（exams.ts）の情報を探す。
 *
 * @param exam 試験の ID
 * @returns 試験の情報。一覧にない ID なら undefined（新しい試験を API だけ先に足したときなど）
 */
export function examEntry(exam: PortalExamId): ExamEntry | undefined {
  return EXAMS.find((e) => e.id === exam);
}

/**
 * その試験のサイトの、マイページの URL。
 *
 * @param entry 試験の情報
 * @returns マイページの絶対 URL（例：https://fe.study-shiken.com/mypage）
 */
export function examMyPageUrl(entry: ExamEntry): string {
  return `${entry.url}/mypage`;
}
