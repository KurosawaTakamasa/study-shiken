/*
  ================================================================
  1問ずつの記録（この端末の localStorage）の、生物のアプリでの設定
  ================================================================
  記録の形・読み書き・集計は、情報Ⅰのアプリと共通のパッケージ packages/single-core にあります（2026-11-30）。
  ここでは、生物のアプリで使うキーの名前と、範囲（分野）の呼び名だけを決めます。

  ■ キーの名前
    回の記録（src/lib/history.ts の "study-shiken-bio-history-v1"）にそろえて "study-shiken-bio-single-v1" にします。
    末尾の v1 は保存の形の版です。形を変えたら v2 にします（古い形のデータを読み違えないように）。
    残すのは、問題の ID・正解したか・解いた日時だけです（個人情報は残さない。packages/single-core/src/record.ts）。
*/

import { FIELDS, fieldName, type FieldId } from "@study-shiken/bio-core/fields";
import { createSingleStore } from "@study-shiken/single-core/store";

/** 1問ずつの記録の読み書きの道具（localStorage のキーは "study-shiken-bio-single-v1"） */
export const singleStore = createSingleStore("study-shiken-bio-single-v1");

/** 範囲（分野）の並び（記録のページの分野別の表と、はじめの画面の選択肢の順） */
export const SINGLE_GROUPS: readonly FieldId[] = FIELDS.map((f) => f.id);

/**
 * 範囲（分野）の呼び名。生物基礎では、分野の番号＝授業資料の章の番号です（packages/bio-core/src/fields.ts）。
 *
 * @param field 分野の番号（null ならすべて）
 * @returns 「分野3：ヒトの体の調節」や「すべての分野」
 */
export function groupLabel(field: FieldId | null): string {
  return field === null ? "すべての分野" : `分野${field}：${fieldName(field)}`;
}
