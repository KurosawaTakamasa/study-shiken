/*
  ================================================================
  問題文・解説の文の中の「飾り」を読み分ける（太字と空欄）／プログラムの行の字下げを読み分ける
  ================================================================
  文の中では、次の2つの書き方だけが使えます。

    **ことば** … 太字
    {{ア}}     … 空欄 ア（画面では四角い枠に「ア」と出す）

  HTML の文字列を作らずに「部分の並び」にして返すのは、画面の部品（React）に1つずつ安全に書き出してもらうためです。
  HTML を流し込む dangerouslySetInnerHTML を使わずに済みます（CLAUDE.md の「絶対に守るルール」7 と同じ考え方）。

  ■ プログラムの字下げ（splitGuide）
    共通テスト用プログラム表記では、繰り返しや条件分岐の範囲を、行の頭の「｜」（範囲が続く）と「⎿」（範囲の最後の行）で示します
    （大学入試センター「令和7年度 試作問題『情報』の概要」の「共通テスト用プログラム表記の例示」）。
    画面では、この印の部分を薄い色で、命令の部分を濃い色で出すと読みやすいので、行を2つに分けます。
*/

/** 文の部分1つ（ふつうの文字・太字・空欄） */
export type InlinePart = { kind: "text" | "bold"; text: string } | { kind: "blank"; id: string };

/** 太字と空欄を見つける正規表現（() で囲むと、split の結果に区切りの部分も残る） */
const INLINE_PATTERN = /(\*\*.+?\*\*|\{\{[ア-ン]\}\})/;

/**
 * 文を、ふつうの部分・太字・空欄に分ける。
 *
 * @param text 文（例："i を {{ア}} から **要素数(Hosu)** まで"）
 * @returns 部分の並び（空の部分は入れない）
 */
export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  for (const piece of text.split(INLINE_PATTERN)) {
    if (piece.length === 0) continue;
    if (piece.startsWith("**") && piece.endsWith("**") && piece.length > 4) {
      parts.push({ kind: "bold", text: piece.slice(2, -2) });
    } else if (/^\{\{[ア-ン]\}\}$/.test(piece)) {
      parts.push({ kind: "blank", id: piece.slice(2, -2) });
    } else {
      parts.push({ kind: "text", text: piece });
    }
  }
  return parts;
}

/**
 * 文の中で使っている空欄の記号を、出てきた順に返す（同じ空欄が2回出ても1回だけ）。
 * 形式チェック（check.ts）で「宣言した空欄が問題文にあるか」を確かめるのに使う。
 *
 * @param text 文
 * @returns 空欄の記号の並び
 */
export function blanksIn(text: string): string[] {
  const ids = parseInline(text).flatMap((p) => (p.kind === "blank" ? [p.id] : []));
  return [...new Set(ids)];
}

/** 字下げの印（｜と⎿）と、その間の空白（半角・全角） */
const GUIDE_PATTERN = /^[｜⎿ 　]*/;

/**
 * プログラムの1行を、行の頭の字下げの印（｜・⎿ と空白）と、命令の部分に分ける。
 *
 * @param line プログラムの1行（例："｜ ⎿ kaisu = kaisu + 1"）
 * @returns guide（字下げの印。例："｜ ⎿ "）と code（命令。例："kaisu = kaisu + 1"）
 */
export function splitGuide(line: string): { guide: string; code: string } {
  const guide = line.match(GUIDE_PATTERN)?.[0] ?? "";
  return { guide, code: line.slice(guide.length) };
}

/**
 * プログラムの行番号を、本番の問題冊子と同じ「(01)」の形にする。
 *
 * @param n 行番号（1 から）
 * @param total 全体の行数（100行以上なら3桁にそろえる）
 * @returns 例：(01)
 */
export function lineLabel(n: number, total: number): string {
  const width = Math.max(2, String(total).length);
  return `(${String(n).padStart(width, "0")})`;
}
