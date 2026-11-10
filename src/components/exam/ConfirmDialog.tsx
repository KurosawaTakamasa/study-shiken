"use client";
/*
  ================================================================
  ConfirmDialog：確認のための小さな画面（ダイアログ）
  ================================================================
  「解答を終了しますか？」「中断しますか？」のような確認に使います。

  HTML の <dialog> 要素を使っています。showModal() で開くと、
  ・後ろの画面を操作できなくなる
  ・Tab キーでの移動がダイアログの中だけになる
  ・Esc キーで閉じられる
  といった、確認画面に必要な動きをブラウザが用意してくれます（自分で作るより確実なため）。

  "use client" にしているのは、開く・閉じるを useEffect（表示のあとに動く処理）で行うためです。
*/

import { useEffect, useRef, type ReactNode } from "react";

import { buttonClass } from "@/components/ui/Button";

/**
 * 確認ダイアログ。
 *
 * @param props.open 開いているかどうか
 * @param props.title 見出し
 * @param props.children 本文
 * @param props.confirmLabel 実行するボタンの文字（例：「提出する」）
 * @param props.cancelLabel やめるボタンの文字（例：「解答に戻る」）
 * @param props.onConfirm 実行するボタンを押したときに呼ぶ関数
 * @param props.onCancel やめるボタン・Esc キーで閉じたときに呼ぶ関数
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  // useRef ＝ 画面の要素（ここでは <dialog>）を、あとからプログラムで操作するための「入れ物」
  const ref = useRef<HTMLDialogElement>(null);

  // open の値に合わせて、ダイアログを開く・閉じる
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      // Esc キーで閉じられたとき。ブラウザに閉じさせず、親の状態（open）を変えて閉じる
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      aria-labelledby="confirm-title"
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-md p-0 backdrop:bg-black/40"
    >
      <div className="p-5">
        <h2 id="confirm-title" className="mb-3 text-lg font-bold text-navy">
          {title}
        </h2>
        <div className="mb-5 text-sm">{children}</div>
        {/*
          ボタンは共通の見た目（buttonClass）を使う。高さ 44px 以上で押しやすく、Tab で選んだときに枠が出る。
          「やめる」を左、「実行する」を右に置く（本番の CBT の確認画面と同じく、進む操作を右にそろえる）。
          スマホ幅で文字が長くても、はみ出さずに折り返せるように flex-wrap にしている。
        */}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onCancel} className={buttonClass("secondary")}>
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} className={buttonClass("primary")}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
