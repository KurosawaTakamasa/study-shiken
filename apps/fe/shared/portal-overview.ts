/*
  ================================================================
  入口（study-shiken.com）のマイページに返すデータの形（2026-11-29。docs/spec/10-multi-exam.md 9-11）
  ================================================================
  Lambda getPortalOverview（apps/fe/amplify/functions/portal-get-overview）が作り、入口のアプリ（apps/portal）の /mypage が表示します。
  2つのアプリで同じ形を使うため、型をここ1か所に書きます（入口のアプリは、相対パスでこのファイルを読みます）。

  ■ 決まり
    - 本人の分だけ（ログインした人の sub で読む）。
    - 勉強していない試験（模擬試験・練習・1問ずつのどれも解いていない試験）は exams に入れない（開発者の決定）。
    - 連続学習日数は試験をまたいで1つ（2026-11-28 の決定）。
*/

import type { InProgressItem } from "./in-progress";

/** 試験の ID（入口の apps/portal/src/lib/exams.ts の id と同じ） */
export type PortalExamId = "fe" | "aif" | "clf" | "saa" | "aib" | "sc"; // clf・saa・aib は AWS 認定（AWS-7。aib は 2026-12-03 に足した）。sc は情報処理安全確保支援士 科目A-2（2026-12-05）

/** 試験1つ分の状況 */
export type PortalExamOverview = {
  exam: PortalExamId;
  /** 解いた問題の数（模擬試験・練習・1問ずつの合計。同じ問題を何回解いても、解いた回数だけ数える） */
  answeredCount: number;
  /** 受験の回数（模擬試験と練習。1問ずつは含まない） */
  attemptCount: number;
  /** 最後に解いた日時（ISO 形式）。なければ null */
  lastStudiedAt: string | null;
  /** 最近（新しいほうから最大5回）の受験の正答率の平均（0〜100 の整数）。受験がなければ null */
  recentRate: number | null;
  /**
   * 合格の目安までの距離。模擬試験をまだ受けていなければ null。
   *   基本情報 … unit "点"：value＝最近の模擬試験の得点（1000点満点）、target＝600
   *   AWS AI  … unit "%"：value＝最近の模擬試験の正答率、target＝70（このサイトの目安）
   *   CLF・SAA … unit "%"：AWS AI と同じ。target＝CLF 70・SAA 72・AIB 70（このサイトの目安。packages/cert-core の試験の設定）
   */
  pass: { unit: "点" | "%"; value: number; target: number } | null;
  /** いちばん正答率の低い分野（基本情報は細かい分野、AWS AI は5つの分野）。記録が少なくて決められなければ null */
  weak: { label: string; rate: number } | null;
  /** 次にやることのリンク（最大3つ。href は、その試験のサイトの絶対 URL） */
  next: { label: string; href: string }[];
};

/** getPortalOverview の返り値 */
export type PortalOverview = {
  /** 連続学習日数（試験をまたいで1つ）。記録がなければ null */
  streak: { current: number; longest: number; studiedToday: boolean } | null;
  /** 勉強している試験だけ（並びは exams.ts と同じ：基本情報 → AWS AI → クラウドプラクティショナー → ソリューションアーキテクト アソシエイト） */
  exams: PortalExamOverview[];
  /**
   * 解いている途中の回（全部の試験をまとめて、最後に触った日時の新しい順。href は各試験のサイトの絶対 URL）。2026-12-06 に足した。
   * 選んだ答えの中身・正解・解説は入れず、答えた数と全部の数だけ（shared/in-progress.ts）。
   * 前の Lambda（apps/fe/amplify）は返さないので、ない（undefined）ときは「途中の回はない」とみなす。
   */
  inProgress?: InProgressItem[];
};
