/*
  ================================================================
  ボタンとリンクボタン（M5：全体のデザインの統一）
  ================================================================
  アプリのボタンの見た目を、ここで1つに決めます。画面ごとに Tailwind のクラスを書くと、
  少しずつ色や大きさがずれていくので、ボタンはこの部品（またはクラスを作る関数 buttonClass）を使います。

    primary   … いちばん大事な操作（開始する・解答する・申し込む など）。1画面に1つが目安
    secondary … それ以外の操作（戻る・キャンセル・前へ／次へ など）
    danger    … 消す操作（受験日を消す など）

  どの見た目でも、キーボードで選んだとき（フォーカス）に、はっきりした枠が出ます（アクセシビリティ）。
  "use client" を付けていないので、サーバー側の部品からも、ブラウザ側の部品からも使えます。

  2026-11-28（MX-4）：入口（apps/portal）・基本情報（apps/fe）・AWS AI（apps/aif）の3つのアプリで同じ部品を使うので、
  ここ（packages/ui）に1つだけ置くことにした。各アプリの src/components/ui/ のファイルは、ここを読み込み直すだけ。
  色（bg-navy など）は、各アプリの globals.css の @theme で決めている（アプリごとに同じ値）。
*/

import Link from "next/link";
import type { ComponentProps } from "react";

/** ボタンの見た目の種類 */
export type ButtonVariant = "primary" | "secondary" | "danger";
/** ボタンの大きさ */
export type ButtonSize = "md" | "lg";

/** 見た目ごとのクラス */
const VARIANT_CLASS: Record<ButtonVariant, string> = {
  /*
    2026-12-01（UI の見直し）：枠を 2px から 1px にして軽くし、primary には紺の薄い影を付けて「押せる」ことを示す。
    secondary の枠は、背景（灰色）の上でも形が分かるよう、薄い灰色ではなく紺を薄くした色にする。
  */
  primary: "bg-navy text-white hover:bg-navy2 border border-navy shadow-sm shadow-navy/25 hover:shadow-md hover:shadow-navy/25",
  secondary: "bg-white text-navy border border-navy/30 shadow-sm shadow-navy/5 hover:border-navy/70 hover:bg-[#f7f9fc]",
  danger: "bg-white text-ng border border-ng/50 hover:border-ng hover:bg-red-50/40",
};

/** 大きさごとのクラス（押しやすいよう、高さは 44px 以上にする） */
const SIZE_CLASS: Record<ButtonSize, string> = {
  md: "min-h-11 px-4 py-2",
  lg: "min-h-12 px-6 py-3 text-lg",
};

/**
 * ボタンのクラスを作る（<button> や <Link> に、自分でクラスを付けたいときに使う）。
 *
 * @param variant 見た目の種類（省略時は primary）
 * @param size 大きさ（省略時は md）
 * @param extra 足したいクラス（幅など）
 */
export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra = ""): string {
  return [
    // rounded-lg ＝ 角を少し大きめに丸める。transition ＝ 色・影・位置の変化をなめらかにする（2026-12-01）
    "inline-flex items-center justify-center gap-2 rounded-lg font-bold tracking-wide transition duration-150",
    // active ＝ 押しているあいだ。1px 下げて、押した手ごたえを出す（disabled のときは動かさない）
    "enabled:active:translate-y-px",
    // leading-normal ＝ 行間 1.5。リンクのボタン（<a>）も <button> と同じ高さにする（polish.css で本文の行間を 1.8 にしたため）
    "leading-normal",
    // focus-visible ＝ キーボードで選んだときだけ出る枠。マウスで押したときには出ない
    "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel",
    "disabled:cursor-not-allowed disabled:opacity-50",
    VARIANT_CLASS[variant],
    SIZE_CLASS[size],
    extra,
  ].join(" ");
}

/**
 * ボタン（<button>）。
 *
 * @param props.variant 見た目の種類
 * @param props.size 大きさ
 * そのほかの props（onClick・disabled・type など）は、ふつうの <button> と同じ
 */
export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...rest
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...rest} />;
}

/**
 * ボタンの見た目のリンク（画面の移動に使う。中身は next/link の Link）。
 *
 * @param props.href 移動先
 * @param props.variant 見た目の種類
 * @param props.size 大きさ
 */
export function LinkButton({
  variant = "primary",
  size = "md",
  className = "",
  ...rest
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />;
}
