/*
  解答画面の「画面の色」（地の色と文字の色の組み合わせ。2026-12-14 開発者の依頼）。

  AWS の本番の試験（テストセンターの CBT）では、画面の右上のプルダウンで、
  白・青・黒などの地の色と、黒・青・白・黄色などの文字の色の組み合わせを選べる。それに合わせる。
  読みにくい組み合わせ（白の地に黄色の文字など）は入れていない。どの組み合わせも、文字と地の差は 4.5:1 以上。

  しくみ：色の名前（--color-paper など。brand.css・globals.css で決めている）を、問題のカードのまわりだけで入れかえる。
  Tailwind の bg-paper・text-ink などは、この名前の値を読むので、カードの中の文字と地の色がまとめて変わる。

  選んだ組み合わせは、その端末の localStorage に覚える（次に解くときも同じ色になる。サーバーには送らない）。
  localStorage ＝ ブラウザの中に、サイトごとに文字を覚えておく場所。使えない環境もあるので、読み書きは try/catch で囲む。
*/
import type { CSSProperties } from "react";

/** localStorage のキー（v1 ＝ 保存の形の版。形を変えたら版を上げ、古い値は「標準」として読む） */
export const COLOR_SCHEME_KEY = "ss-cbt-color:v1";

/** 1つの組み合わせで入れかえる色 */
type SchemeColors = {
  paper: string; // 地の色
  ink: string; //   文字の色
  sub: string; //   補足の文字（分野の名前など）
  line: string; //  枠線
  navy: string; //  強めの文字（「2つ選択」の注意など）
  sel: string; //   選んだ選択肢の枠
  tint: string; //  選んだ選択肢の地
};

/** 選べる組み合わせ（並びはプルダウンの順。最初が標準） */
export const COLOR_SCHEMES = [
  { id: "standard", label: "標準（白の地に黒の文字）", colors: null },
  {
    id: "white-blue",
    label: "白の地に青の文字",
    colors: { paper: "#ffffff", ink: "#0a3a8c", sub: "#0a3a8c", line: "#9fb3d6", navy: "#0a3a8c", sel: "#2c6bd6", tint: "#e3edfb" },
  },
  {
    id: "yellow-black",
    label: "黄色の地に黒の文字",
    colors: { paper: "#fff8c4", ink: "#111111", sub: "#3d3d3d", line: "#b8ac5c", navy: "#111111", sel: "#1d4fae", tint: "#dbe7ff" },
  },
  {
    id: "lightblue-black",
    label: "うすい青の地に黒の文字",
    colors: { paper: "#dcebfb", ink: "#111111", sub: "#333333", line: "#8fb1d9", navy: "#0d2b5c", sel: "#1d4fae", tint: "#b9d4f5" },
  },
  {
    id: "blue-white",
    label: "青の地に白の文字",
    colors: { paper: "#0b3477", ink: "#ffffff", sub: "#dbe5f5", line: "#5b7fb8", navy: "#ffffff", sel: "#ffd84a", tint: "#1d4f9e" },
  },
  {
    id: "blue-yellow",
    label: "青の地に黄色の文字",
    colors: { paper: "#0b3477", ink: "#ffe14d", sub: "#ffe98a", line: "#5b7fb8", navy: "#ffe14d", sel: "#ffffff", tint: "#1d4f9e" },
  },
  {
    id: "black-white",
    label: "黒の地に白の文字",
    colors: { paper: "#000000", ink: "#ffffff", sub: "#d0d0d0", line: "#6b6b6b", navy: "#ffffff", sel: "#ffd84a", tint: "#2a2a2a" },
  },
  {
    id: "black-yellow",
    label: "黒の地に黄色の文字",
    colors: { paper: "#000000", ink: "#ffe14d", sub: "#ffe98a", line: "#6b6b6b", navy: "#ffe14d", sel: "#ffffff", tint: "#2a2a2a" },
  },
] as const satisfies readonly { id: string; label: string; colors: SchemeColors | null }[];

export type ColorSchemeId = (typeof COLOR_SCHEMES)[number]["id"];

/**
 * localStorage の値を、組み合わせの ID に直す（知らない値は標準。書きかえられても困らないように）。
 *
 * @param raw localStorage の値（ないときは null）
 */
export function parseColorScheme(raw: string | null): ColorSchemeId {
  return COLOR_SCHEMES.find((s) => s.id === raw)?.id ?? "standard";
}

/** 覚えている組み合わせを読む（読めないときは標準） */
export function readColorScheme(): ColorSchemeId {
  try {
    return parseColorScheme(window.localStorage.getItem(COLOR_SCHEME_KEY));
  } catch {
    return "standard";
  }
}

/**
 * 組み合わせを覚える（覚えられなくても、今の画面の色は変わる）。
 *
 * @param id 組み合わせの ID
 */
export function saveColorScheme(id: ColorSchemeId): void {
  try {
    if (id === "standard") window.localStorage.removeItem(COLOR_SCHEME_KEY);
    else window.localStorage.setItem(COLOR_SCHEME_KEY, id);
  } catch {
    // プライベートブラウズなどで使えないときは、覚えずに続ける
  }
}

/**
 * 組み合わせの色を、要素の style に入れる形（CSS の変数）にする。標準のときは何も入れない。
 *
 * @param id 組み合わせの ID
 */
export function colorSchemeStyle(id: ColorSchemeId): CSSProperties | undefined {
  const colors = COLOR_SCHEMES.find((s) => s.id === id)?.colors;
  if (!colors) return undefined;
  // CSS の変数（--color-paper など）は、React の style の型にないので、文字のキーの入れ物として渡す
  return {
    "--color-paper": colors.paper,
    "--color-ink": colors.ink,
    "--color-sub": colors.sub,
    "--color-line": colors.line,
    "--color-navy": colors.navy,
    "--color-sel": colors.sel,
    // 選んだ選択肢の地。選択肢は bg-[var(--cbt-selected,#eff6ff)] で読む（標準のときは、いままでと同じうすい青）
    "--cbt-selected": colors.tint,
    color: colors.ink,
  } as CSSProperties;
}

/**
 * 色を標準に戻す style（色を変えたカードの中でも、コードのかたまり・表は白の地のまま見せるため）。
 * 中の部品が bg-slate-50 など決まった明るい地を使っているので、文字の色だけ変わると読めなくなるのを防ぐ。
 */
export const STANDARD_COLORS_STYLE = {
  "--color-paper": "#ffffff",
  "--color-ink": "#1a1a1a",
  "--color-sub": "#5b6470",
  "--color-line": "#c9d1dc",
  "--color-navy": "#1f3a68",
  color: "#1a1a1a",
} as CSSProperties;
