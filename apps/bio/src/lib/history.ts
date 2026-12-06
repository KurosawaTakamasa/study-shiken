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

import { addEntry, HISTORY_KEY, parseHistory, type HistoryEntry } from "./history-data";

// 記録の形・項目の名前・parseHistory などは history-data.ts に分けた（G-6）。今までどおり "@/lib/history" から読めるよう、そのまま出す
export * from "./history-data";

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
