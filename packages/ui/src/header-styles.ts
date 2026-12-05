/*
  ================================================================
  サイトのヘッダー（紺の帯）の中の部品の見た目（すべてのサイトで共通。2026-12-05）
  ================================================================
  ヘッダーは、サイトごとに中身（リンクの数・ログインの有無）が違うので、各アプリ（と packages/cert-ui）の layout に1つずつあります。
  そのままだと、リンクの下線の付け方やボタンの枠の太さが、サイトごとに少しずつずれていくので、
  見た目（Tailwind のクラスの並び）だけをここで1つに決め、どのヘッダーもこれを使います（docs/design/brand.md の 7章）。

  ■ 決まり
    ・帯の色は brand.css の .site-header（紺から少し深い紺へ）
    ・リンクは、下線ではなく「うすい白の面」で、マウスを乗せた場所・今いるページを示す（下線より落ち着いて見え、押せる範囲も分かる）
    ・ログインのボタンは、紺の帯の上で目立つよう、白い面に紺の文字（ヘッダーの中で、いちばん押してほしいもの）
    ・キーボードで選んだときの枠は白（紺の背景の上で見えるように。青い枠は紺の上では見えにくい）
*/

/** ヘッダーの帯の中身の並び（ロゴ・リンク・ボタンを1段に並べる）。max-w-… はサイトごとに違うので含めない */
export const HEADER_INNER = "mx-auto flex w-full flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2.5";

/**
 * ロゴ（トップへのリンク）のクラス。
 * min-h-11 ＝ 押せる高さを 44px 以上にする。rounded-lg ＝ キーボードで選んだときの枠を、角の丸い形にする。
 */
export const HEADER_BRAND_LINK =
  "flex min-h-11 min-w-0 items-center rounded-lg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";

/**
 * ヘッダーの文字のリンク（模擬試験・練習 など）のクラス。
 * aria-[current=page]: ＝ aria-current="page" が付いたリンク（今いるページ）だけに効く書き方。
 */
export const HEADER_NAV_LINK =
  "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 whitespace-nowrap text-white/85 transition-colors hover:bg-white/10 hover:text-white aria-[current=page]:bg-white/15 aria-[current=page]:text-white focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-white";

/** ヘッダーの「ログイン」など、いちばん押してほしいボタン（白い面に紺の文字） */
export const HEADER_CTA =
  "inline-flex min-h-10 items-center justify-center rounded-lg bg-white px-4 text-sm font-bold whitespace-nowrap text-navy shadow-sm shadow-black/10 transition-colors hover:bg-tint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";

/** ヘッダーの「ログアウト」など、控えめなボタン（白い細い枠） */
export const HEADER_GHOST =
  "inline-flex min-h-10 items-center justify-center rounded-lg border border-white/35 px-4 text-sm font-bold whitespace-nowrap text-white transition-colors hover:bg-white/10 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";

/** スマホの「メニュー」ボタン（白い細い枠。開いているときは面を少し明るくする） */
export const HEADER_MENU_BUTTON =
  "inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg border border-white/35 bg-white/5 px-3 text-[15px] font-bold whitespace-nowrap transition-colors hover:bg-white/10 aria-expanded:bg-white/15 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";

/** スマホのメニューを開いたときの、ヘッダーのすぐ下に重ねて出す板 */
export const HEADER_MENU_PANEL = "absolute inset-x-0 top-full z-40 border-t border-white/15 bg-navy-deep px-4 pb-4 shadow-xl shadow-black/20";
