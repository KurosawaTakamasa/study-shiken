/*
  ================================================================
  M3 までの「仮のセット」（学校用アプリの12セット）の設定
  ================================================================
  M1〜M2 では、学校用アプリの12セット（content/questions/legacy-map.json）を仮のセットとして使います。
  M3 で、問題プールから模擬試験10セット・練習30セットを作り直し、このファイルは使わなくなります。

  画面（src/lib/sets.ts）と、DB への投入スクリプト（scripts/seed.ts）の両方がこのファイルを読みます。
  無料かどうかを1か所で決めておかないと、画面では「無料」と出ているのに
  サーバーでは有料として断られる、といった食い違いが起きるためです。
*/

import type { ExamMode } from "./grading";

/** 仮のセットのまとまり */
export type LegacySetGroup = "sample" | "mini" | "full";

/**
 * 無料のセット（ゲスト・無料会員も解ける）。2026-11-08 に開発者が決定。
 * お試し（5問）と本番形式 第1回（20問）の25問が「無料問題」になります。
 * 5問ミニテストと本番形式 第2〜5回は有料です。
 */
export const FREE_LEGACY_SET_IDS: readonly string[] = ["sample-01", "full-01"];

/**
 * 採点の仕方を、まとまりから決める。
 * 本番形式（20問）は模擬試験として1000点換算、それ以外は練習として正解数で採点する。
 */
export function legacyModeOf(group: LegacySetGroup): ExamMode {
  return group === "full" ? "mock" : "practice";
}

/** 無料のセットかどうか */
export function isFreeLegacySet(setId: string): boolean {
  return FREE_LEGACY_SET_IDS.includes(setId);
}
