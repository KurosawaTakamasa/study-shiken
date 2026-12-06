/*
  ================================================================
  この端末の記録（localStorage）の形と、純粋な関数（G-6 で history.ts から分けた）
  ================================================================
  記録の形・項目の名前・上限・読み方（parseHistory）・足し方（addEntry）だけを置きます。localStorage には触りません。
  API の Worker（apps/api。ブラウザの window がない場所）も、アカウントに保存した記録を確かめるために、
  src/lib/backup-spec.ts を通してこのファイルを読むので、window に触れるものを置かないためです。
  localStorage の説明と、読み書きする関数は src/lib/history.ts にあります（history.ts は、このファイルの中身もそのまま出しています）。
*/

import type { FieldId } from "@study-shiken/bio-core/fields";

/** localStorage の項目の名前 */
export const HISTORY_KEY = "study-shiken-bio-history-v1";
/**
 * 記録が変わったことを、同じタブの中の部品に知らせるための出来事（Event）の名前。
 * 記録の書き出し・読み込み（src/lib/backup.ts。G-1）で記録を入れたときに、開いている一覧（HistoryView）に読み直してもらうため。
 */
export const HISTORY_CHANGED = "study-shiken-bio-history-changed";
/** 残す記録の数の上限（古いものから消す。保存できる量には限りがあるため） */
export const HISTORY_LIMIT = 100;

/** 1回分の記録 */
export type HistoryEntry = {
  setId: string;
  title: string;
  /** 解いた日時（ISO 8601 の文字。例 "2026-11-29T10:00:00.000Z"） */
  at: string;
  earned: number;
  max: number;
  /** 分野ごとの点 */
  byField: { field: FieldId; earned: number; max: number }[];
};

/**
 * 保存されていた文字を、記録の並びとして読む。形の違うもの（書き換えられた・古い形）は捨てる。
 * 純粋な関数にしてあるので、localStorage がなくても単体テストできる。
 *
 * @param raw localStorage から読んだ文字（なければ null）
 * @returns 記録の並び（新しい順）
 */
export function parseHistory(raw: string | null): HistoryEntry[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  return data.filter(
    (e): e is HistoryEntry =>
      !!e &&
      typeof e === "object" &&
      typeof e.setId === "string" &&
      typeof e.title === "string" &&
      typeof e.at === "string" &&
      Number.isFinite(e.earned) &&
      Number.isFinite(e.max) &&
      Array.isArray(e.byField),
  );
}

/**
 * 記録を1つ足した並びを作る（新しいものを先頭に。上限を超えた古いものは消す）。
 *
 * @param list 今の記録
 * @param entry 足す記録
 * @returns 新しい並び
 */
export function addEntry(list: readonly HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  return [entry, ...list].slice(0, HISTORY_LIMIT);
}
