/*
  ================================================================
  問題文の部品（ブロック）を調べる関数
  ================================================================
  「解答群の部品はどれか」「選択肢はいくつあるか」「本文にどんな空欄があるか」を調べます。
  既存問題の取り込み（scripts/import-legacy.ts）と形式チェック（scripts/content-check.ts）の両方で、
  同じ数え方を使うためにここにまとめています（M0.5 以降は画面の表示でも使う予定）。
  どれも、引数だけから結果が決まる「純粋な関数」なので、単体テストがしやすくなっています。
*/

import type { AnswerGroupBlock, Block } from "./types/question";

/**
 * 問題文の部品の中から、解答群の部品（list / grid / choices）をすべて取り出す。
 * 正しい問題なら、ちょうど1つ見つかる（2つ以上や0個なら、形式チェックでエラーにする）。
 *
 * @param blocks 問題文の部品の配列
 * @returns 解答群の部品の配列
 */
export function findAnswerGroups(blocks: Block[]): AnswerGroupBlock[] {
  /*
    filter は「条件に合う要素だけを残した新しい配列」を返します。
    「b is AnswerGroupBlock」は型ガードという書き方で、
    「この関数が true を返した要素は AnswerGroupBlock 型だ」と TypeScript に伝えています。
    これがないと、filter の結果は Block[] のままで、rows や items を安全に読めません。
  */
  return blocks.filter(
    (b): b is AnswerGroupBlock => b.t === "list" || b.t === "grid" || b.t === "choices",
  );
}

/**
 * 解答群の部品から、選択肢の数を数える。
 * 表の形（choices）は行の数、それ以外は items の数が選択肢の数になる。
 *
 * @param group 解答群の部品
 * @returns 選択肢の数（＝画面に並べる解答ボタンの数）
 */
export function countOptions(group: AnswerGroupBlock): number {
  return group.t === "choices" ? group.rows.length : group.items.length;
}

/*
  空欄の書き方 {{a}} を見つけるための正規表現です。
  正規表現（RegExp）＝文字列の「パターン」を書く方法です。
    \{\{ と \}\}   … 「{{」「}}」そのもの（{ は特別な意味を持つので \ を付ける）
    ([^{}\s,]{0,4}) … 中かっこ・空白・カンマ以外の文字が0〜4文字。( ) の中身を「空欄の名前」として取り出す
    g              … 文字列の中のすべての一致を探す
  学校用アプリ（2026_ymg_fe/index.html）の表示と同じパターンです。
*/
const BLANK_PATTERN = /\{\{([^{}\s,]{0,4})\}\}/g;

/**
 * 文字列の中の空欄の名前を、出てきた順にすべて返す。
 * 例：「{{a}} と {{b}} と {{}}」→ ["a", "b", ""]（名前のない空欄は空文字）
 *
 * @param text 調べる文字列
 * @returns 空欄の名前の配列
 */
export function findBlankLabels(text: string): string[] {
  // matchAll は一致したものを1つずつ返す。m[1] が ( ) の中で取り出した「空欄の名前」
  return [...text.matchAll(BLANK_PATTERN)].map((m) => m[1]);
}

/**
 * 問題文のうち、解答群「以外」の部品に出てくる、名前つきの空欄（{{a}} など）を集める。
 * 同じ名前は1つにまとめる。名前のない空欄 {{}} は含めない。
 *
 * @param blocks 問題文の部品の配列
 * @returns 空欄の名前の一覧（重複なし、出てきた順）
 */
export function findNamedBlanks(blocks: Block[]): string[] {
  const names: string[] = [];
  for (const b of blocks) {
    // 解答群の中の文字は「選択肢」なので、空欄の数には入れない
    if (b.t === "list" || b.t === "grid" || b.t === "choices") continue;
    for (const text of textsOf(b)) {
      for (const name of findBlankLabels(text)) {
        if (name !== "" && !names.includes(name)) names.push(name);
      }
    }
  }
  return names;
}

/**
 * 部品が持っている文字列を、種類に関係なくすべて取り出す（空欄を探すため）。
 * SVG は図なので、空欄を探す対象にしない。
 */
function textsOf(b: Block): string[] {
  /*
    switch で b.t を見分けると、各 case の中では TypeScript が b の型を絞り込んでくれます
    （例：case "table" の中では b.head や b.rows が使える）。
  */
  switch (b.t) {
    case "table":
      return [...b.head, ...b.rows.flat(), b.caption ?? ""];
    case "box":
      return [...b.lines, b.caption ?? ""];
    case "svg":
      return [b.caption ?? ""];
    case "list":
    case "grid":
      return b.items;
    case "choices":
      return [...b.head, ...b.rows.flat()];
    default:
      // ここに来るのは文章1つだけの部品（lead, p, code など）
      return [b.text];
  }
}
