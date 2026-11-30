/*
  ================================================================
  1問ずつの記録（この端末の localStorage）の、情報Ⅰのアプリでの設定
  ================================================================
  記録の形・読み書き・集計は、生物のアプリと共通のパッケージ packages/single-core にあります（2026-11-30）。
  ここでは、情報Ⅰのアプリで使うキーの名前と、範囲（分野）の呼び名だけを決めます。

  ■ キーの名前
    回の記録（src/lib/guest-records.ts の "joho1.guest-records.v1"）にそろえて "joho1.single-record.v1" にします。
    末尾の v1 は保存の形の版です。形を変えたら v2 にします（古い形のデータを読み違えないように）。
    残すのは、問題の ID・正解したか・解いた日時だけです（個人情報は残さない。packages/single-core/src/record.ts）。
*/

import { AREAS, type AreaId } from "@study-shiken/joho1-core/topics";
import { createSingleStore } from "@study-shiken/single-core/store";

/** 1問ずつの記録の読み書きの道具（localStorage のキーは "joho1.single-record.v1"） */
export const singleStore = createSingleStore("joho1.single-record.v1");

/** 範囲（分野）の並び（記録のページの分野別の表と、はじめの画面の選択肢の順） */
export const SINGLE_GROUPS: readonly AreaId[] = AREAS.map((a) => a.id);

/**
 * 範囲（分野）の呼び名。
 *
 * @param area 分野の番号（null ならすべて）
 * @returns 「分野(3) コンピュータとプログラミング」や「すべての分野」
 */
export function groupLabel(area: AreaId | null): string {
  if (area === null) return "すべての分野";
  return `分野(${area}) ${AREAS.find((a) => a.id === area)?.name ?? ""}`;
}
