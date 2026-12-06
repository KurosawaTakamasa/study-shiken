/*
  ================================================================
  この端末の記録（localStorage）
  ================================================================
  このアプリはログインなしで使う形なので、解いた結果はサーバーに送らず、利用者のブラウザの中（localStorage）にだけ残します
  （2026-11-29 の開発者の決定。docs/spec/11-biology.md 0章・7章の案A）。

  ■ localStorage とは
    ブラウザが、サイトごとに文字を少しだけ保存しておける場所です。サーバーには送られません。
    そのため、ほかの端末・ほかのブラウザからは見えませんし、ブラウザの「サイトのデータを消す」で消えます。
    画面にも「この端末の中だけに保存」と書きます。

  ■ 保存するもの（個人を特定する情報は入れない）
    回の ID と名前・解いた日時・得点・分野ごとの点だけです。名前やメールアドレスなどは入れません。

  ■ 読み書きが失敗することがある
    プライベートブラウズ（シークレットモード）や、サイトのデータを保存しない設定では、localStorage が使えず、
    読み書きでエラーになることがあります。記録はおまけの機能なので、失敗しても画面は止めず、
    「記録できなかった」とだけ扱います（try/catch で包む）。

  ■ 形が変わったら
    保存の形を変えるときは、名前の版（KEY の -v1）を上げます。古い形のデータを新しい形として読んで、画面が壊れないようにするためです。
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

/**
 * この端末の記録を読む（ブラウザの中だけで呼ぶ）。
 *
 * @returns 記録の並び。読めなければ空
 */
export function readHistory(): HistoryEntry[] {
  try {
    return parseHistory(window.localStorage.getItem(HISTORY_KEY));
  } catch {
    return [];
  }
}

/**
 * この端末に記録を1つ足す（ブラウザの中だけで呼ぶ）。
 *
 * @param entry 足す記録
 * @returns 保存できたら true
 */
export function saveEntry(entry: HistoryEntry): boolean {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(addEntry(readHistory(), entry)));
    return true;
  } catch {
    return false;
  }
}

/**
 * この端末の記録をすべて消す。
 *
 * @returns 消せたら true
 */
export function clearHistory(): boolean {
  try {
    window.localStorage.removeItem(HISTORY_KEY);
    return true;
  } catch {
    return false;
  }
}
