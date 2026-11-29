/*
  ================================================================
  アカウントの設定の入力欄で共通に使う見た目（ラベルと入力欄）（2026-11-29）
  ================================================================
  パスワードの変更（PasswordForm）とメールアドレスの変更（EmailForm）で、同じ見た目にするためにまとめています。
  見た目だけで状態を持たないので、"use client" は要りません（使う側の部品の一部として、ブラウザでも動きます）。
*/

import type { ReactNode } from "react";

/**
 * 入力欄の見た目。
 * min-h-11 ＝ 高さ 44px 以上（指で押しやすい大きさ。docs/design/guidelines.md）。
 * w-full ＝ 横幅いっぱい（375px のスマホでもはみ出さないように、固定の幅は付けない）。
 * text-base ＝ 16px。iPhone の Safari は、16px より小さい入力欄を押すと画面を拡大してしまうため。
 */
export const INPUT_CLASS =
  "min-h-11 w-full rounded-md border border-line bg-white px-3 py-2 text-base focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel disabled:opacity-60";

/**
 * 入力欄のラベル。htmlFor で入力欄の id と結ぶと、ラベルを押しても入力欄に移り、読み上げソフトにも欄の名前が伝わります。
 *
 * @param props.htmlFor 結ぶ入力欄の id
 * @param props.children ラベルの文字
 */
export function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-sm font-bold">
      {children}
    </label>
  );
}
