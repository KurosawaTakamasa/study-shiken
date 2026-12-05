/*
  表示の設定（スマートフォン｜PC・色）を、画面が最初に描かれる前に <html> のクラスにするスクリプト（2026-12-06）。
  各アプリのいちばん外のレイアウトの <head> の中に置きます。中身と理由は display-prefs.ts の説明を見てください。

  dangerouslySetInnerHTML ＝ 文字をそのまま HTML として入れる React の書き方。ここに入れるのは、このファイルの中で
  決めた固定の文字（DISPLAY_PREFS_SCRIPT）だけで、利用者が入力した文字は入らないので、安全に使える
  （CLAUDE.md の決まり「利用者が入力した文字を dangerouslySetInnerHTML で出さない」には当たらない）。
*/

import { DISPLAY_PREFS_SCRIPT } from "./display-prefs";

/**
 * <head> に置く、表示の設定のスクリプト。
 * @returns <script> 要素
 */
export function DisplayPrefsScript() {
  return <script dangerouslySetInnerHTML={{ __html: DISPLAY_PREFS_SCRIPT }} />;
}
