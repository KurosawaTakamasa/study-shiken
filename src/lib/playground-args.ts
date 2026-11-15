/*
  ================================================================
  擬似言語を動かす画面（/playground）：引数の入力を、値に直す
  ================================================================
  画面で関数を選んで実行するとき、利用者は引数を
      {3, 8, 5}, 13
  のように、擬似言語の書き方で1行に入力します。この文字列を、実行エンジン（shared/pseudo/）に渡せる
  値（PseudoValue）の並びに直すのが parseArgs、逆に、値を画面に出す文字列にするのが formatPseudoValue です。

  ■ 書けるもの
      数          3   -2   2.5   （マイナスは全角の「−」「－」でもよい）
      文字列      "abc"          （文字型の1文字も "A" のように書く）
      論理        true   false
      未定義      未定義
      配列        {1, 2, 3}   {{1, 2}, {3, 4}}（二次元配列）   {}（空の配列）
    区切りのコンマは、半角「,」でも全角「，」でもかまいません。
    式（1 + 2 など）や変数の名前は書けません（ここは「決まった値」を渡す場所なので）。

  ■ 読み方のしくみ（再帰下降）
    「値」は「数・文字列・… か、{ 値, 値, … }」と、自分自身を使って決まっています（配列の中に配列が入る）。
    そこで、値を1つ読む関数 readValue が、配列の中身を読むときに自分自身を呼びます。
    このように、文法の形のとおりに関数を呼び合って読む方法を「再帰下降」と言います
    （shared/pseudo/parser.ts も同じ方法です）。

  ■ 純粋な関数
    画面（DOM）にも localStorage にも触れず、同じ文字列を渡せば必ず同じ結果を返します。
    そのため、単体テスト（playground-args.test.ts）で、いろいろな入力を確かめられます。
    また、例外（エラーの throw）を外に出さず、失敗は { ok: false, message } で返します。
    利用者が入力した文字列は何が来るか分からないので、どんな入力でも画面が止まらないようにするためです。
*/

import type { PseudoValue } from "../../shared/pseudo";

/** 引数を読んだ結果。成功なら値の並び、失敗なら利用者に見せる文 */
export type ArgsResult = { ok: true; args: PseudoValue[] } | { ok: false; message: string };

/** 入力できる長さの上限（文字数）。とても長い入力で、ブラウザが重くならないようにするため */
export const ARGS_MAX_LENGTH = 2000;

/**
 * 配列の入れ子の深さの上限。
 * 擬似言語の配列は二次元までですが、少し余裕を持たせています。上限がないと、「{{{{…」と
 * 何千個も並べた入力で、関数の呼出しが深くなりすぎて止まってしまうためです。
 */
const MAX_DEPTH = 4;

/** 読んでいる途中で誤りを見つけたときに投げるもの（このファイルの中だけで使い、外には出さない） */
class ArgsFailure extends Error {}

/** 空白（半角・全角・タブ・改行）かどうか */
function isSpace(ch: string): boolean {
  return ch === " " || ch === "　" || ch === "\t" || ch === "\n" || ch === "\r";
}

/** 区切りのコンマ（半角・全角）かどうか */
function isComma(ch: string): boolean {
  return ch === "," || ch === "，";
}

/**
 * 引数の文字列を、値の並びに直す。
 *
 * @param text 利用者が入力した文字列（例：`{3, 8, 5}, 13`）。空なら、引数なし
 * @returns 成功なら { ok: true, args }、失敗なら { ok: false, message }。例外は投げません
 *
 * 使い方の例：
 *   parseArgs('{3, 8, 5}, 13')  // { ok: true, args: [[3, 8, 5], 13] }
 *   parseArgs('"abc", true')    // { ok: true, args: ["abc", true] }
 *   parseArgs('{1, 2')          // { ok: false, message: "…「}」がありません…" }
 */
export function parseArgs(text: string): ArgsResult {
  if (text.length > ARGS_MAX_LENGTH) {
    return { ok: false, message: `引数が長すぎます（${ARGS_MAX_LENGTH}文字まで入力できます）` };
  }

  let pos = 0; // いま見ている文字の位置（0 から）

  /** 誤りを知らせて、読むのをやめる（never ＝ この関数からは戻ってこない、という型） */
  const fail = (message: string): never => {
    throw new ArgsFailure(message);
  };

  /** 空白を読み飛ばす */
  const skipSpaces = () => {
    while (pos < text.length && isSpace(text[pos])) pos++;
  };

  /**
   * 値を1つ読む（配列なら、中の値も読む）。
   *
   * @param depth いま、配列の何重めの中にいるか（いちばん外は 0）
   */
  const readValue = (depth: number): PseudoValue => {
    skipSpaces();
    if (pos >= text.length) return fail("値が足りません。コンマのあとに、値を書きます");
    const ch = text[pos];

    // 配列：{ 値, 値, … }
    if (ch === "{" || ch === "｛") {
      if (depth >= MAX_DEPTH) return fail("配列の入れ子が深すぎます");
      pos++;
      const items: PseudoValue[] = [];
      skipSpaces();
      if (text[pos] === "}" || text[pos] === "｝") {
        pos++;
        return items; // {} ＝ 空の配列
      }
      for (;;) {
        items.push(readValue(depth + 1));
        skipSpaces();
        if (pos >= text.length) return fail("配列を閉じる「}」がありません");
        if (text[pos] === "}" || text[pos] === "｝") {
          pos++;
          return items;
        }
        if (!isComma(text[pos])) return fail(`配列の中の「${text[pos]}」が読めません。値は「,」で区切ります`);
        pos++;
      }
    }

    // 文字列："…"（閉じる " までを、そのまま中身にする）
    if (ch === '"') {
      const end = text.indexOf('"', pos + 1);
      if (end < 0) return fail("文字列を閉じる「\"」がありません");
      const value = text.slice(pos + 1, end);
      pos = end + 1;
      return value;
    }

    // それ以外：次の区切り（コンマ・かっこ・空白）までを1つの言葉として読む
    const start = pos;
    while (pos < text.length && !isSpace(text[pos]) && !isComma(text[pos]) && !"{}｛｝\"".includes(text[pos])) pos++;
    const word = text.slice(start, pos);
    if (word === "") return fail(`「${ch}」のところに、値がありません`);
    if (word === "true") return true;
    if (word === "false") return false;
    if (word === "未定義") return null;

    // 数：全角のマイナス（−・－）は、半角の「-」に直してから読む
    const normalized = word.replace(/^[−－]/, "-");
    if (/^[-+]?\d+(\.\d+)?$/.test(normalized)) return Number(normalized);

    return fail(
      `「${word}」は、値として読めません。数（3、-2、2.5）、文字列（"abc"）、true・false、未定義、配列（{1, 2, 3}）が書けます`,
    );
  };

  try {
    const args: PseudoValue[] = [];
    skipSpaces();
    if (pos >= text.length) return { ok: true, args }; // 何も書かれていない ＝ 引数なし
    for (;;) {
      args.push(readValue(0));
      skipSpaces();
      if (pos >= text.length) return { ok: true, args };
      if (!isComma(text[pos])) fail(`「${text[pos]}」が読めません。引数は「,」で区切ります`);
      pos++;
    }
  } catch (e) {
    if (e instanceof ArgsFailure) return { ok: false, message: e.message };
    // ここには来ないはずですが、思いがけない例外でも画面を止めないようにしておく
    return { ok: false, message: "引数が読めませんでした" };
  }
}

/**
 * 値を、画面に出す文字列にする（parseArgs の逆。関数の戻り値の表示に使う）。
 *
 * @param value 擬似言語の値
 * @returns 例：3 → "3"、"abc" → "\"abc\""、true → "true"、null → "未定義"、[1, [2, 3]] → "{1, {2, 3}}"
 *
 * 文字列に " を付けるのは、数の 3 と文字列の "3" を見分けられるようにするためです。
 * ここで作った文字列は、画面では React の文字として表示します（HTML としては解釈されません）。
 */
export function formatPseudoValue(value: PseudoValue): string {
  if (value === null) return "未定義";
  if (Array.isArray(value)) return `{${value.map(formatPseudoValue).join(", ")}}`;
  if (typeof value === "string") return `"${value}"`;
  return String(value);
}
