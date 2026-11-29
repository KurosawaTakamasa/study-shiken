/*
  ================================================================
  日本語の文に「ここで折り返してよい」という印を入れる（文節の切れ目）。純粋な関数だけ（画面に触らない）
  ================================================================
  2026-11-30 開発者の依頼「スマホの画面サイズによってデザインが崩れないように」。
  iPhone の Safari は、文節で折り返す CSS（word-break: auto-phrase）に対応していないため、
  「メニュ／ー」「セキュリテ／ィ」のように、言葉の途中で行が折れていました。

  そこで Safari では、文の中の文節の切れ目に「幅のない空白」（U+200B ゼロ幅スペース。目に見えない、折り返してよい印）を入れ、
  CSS の word-break: keep-all（空白などの位置でだけ折り返す）と組み合わせて、文節の切れ目でだけ折り返すようにします。
  文節の切れ目は、Google の BudouX（ブドウエックス。Chrome の auto-phrase と同じ考えで作られた、文節を見つけるしくみ）で見つけます。

  画面に印を入れる部分は JpPhrase.tsx、CSS は jp-wrap.css です。
*/

/** 折り返してよい印（ゼロ幅スペース）。目に見えず、コピーするときは取り除く（JpPhrase.tsx） */
export const ZWSP = "\u200B";

/**
 * 文節の中でも、この記号のあとでは折り返してよい（なかぐろ・縦線・斜線）。
 * BudouX は「スタック・キュー・連結リスト」のような、なかぐろでつないだ言葉を1つの文節にまとめるので、
 * そのままだと長すぎて1行に入らず、言葉の途中で折れてしまうため（2026-11-30 に確かめた）。
 */
const BREAK_AFTER = /([・｜／])(?!\u200B|$)/g;

/** ひらがな・カタカナ・漢字が入っているか（入っていない英数字だけの文は、空白で折り返せるので何もしない） */
const JAPANESE = /[\u3040-\u30ff\u3400-\u9fff]/;

/**
 * 文を文節に分け、切れ目に ZWSP を入れた文を返す。
 *
 * @param text 元の文（すでに ZWSP が入っていてもよい。いったん取り除いてから入れ直す）
 * @param parse 文を文節の配列に分ける関数（ふつうは BudouX の parser.parse。テストでは別の関数を渡せる）
 * @returns 切れ目に ZWSP を入れた文。日本語がない・1文字以下なら、元の文をそのまま返す
 */
export function insertPhraseBreaks(text: string, parse: (s: string) => string[]): string {
  const plain = text.replaceAll(ZWSP, "");
  if (plain.length < 2 || !JAPANESE.test(plain)) return text;
  return parse(plain).join(ZWSP).replace(BREAK_AFTER, "$1" + ZWSP);
}

/**
 * コピーした文から ZWSP を取り除く（貼り付けた先に、見えない文字が入らないように）。
 *
 * @param text コピーした文
 * @returns ZWSP を取り除いた文
 */
export function stripPhraseBreaks(text: string): string {
  return text.replaceAll(ZWSP, "");
}
