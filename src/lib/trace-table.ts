/*
  ================================================================
  trace-table.ts：解説のトレース表を、表（TableBlock）の形に直す
  ================================================================
  アルゴリズムの問題の正解・解説（QuestionKey）には、トレース表（traceTable）が
  付いているものがあります（M8 で付けた。06-question-pool.md）。
  M11 から、これを解説の中に表で表示します（03-features.md 6章）。

  表の見た目は、問題文の表と同じ部品（BlockView の "table"）を使います。
  部品を新しく作らずに済み、問題文の表と同じ線・余白で表示できるからです。
  ここでは、その部品に渡す TableBlock を作るだけの「純粋な関数」を置きます
  （純粋な関数＝同じ引数なら必ず同じ結果を返し、画面や通信に触らない関数。単体テストがしやすい）。
*/

import type { TableBlock, TraceTable } from "@/types/question";

/**
 * 「短い」とみなすセルの文字数の上限。
 * トレース表のセルは、ほとんどが「3」「{5, 2, 3}」のような短い値です。
 * ただし「e.next ← p.next，p.next ← e（挿入後：1 → 3 → 3 → 5）」のように
 * 説明の文が入る列もあります（alg-0023 など）。
 */
export const SHORT_CELL_MAX = 20;

/**
 * 列ごとに、中央揃え・折り返さない表示にするかを決める。
 *
 * 値の列は、中央揃えで折り返さないほうが、行どうしを縦に見比べやすくなります。
 * 一方、長い文の列まで折り返さないと、スマホ幅で表が横に長くなりすぎます。
 * そこで「その列のセルが全部短い」列だけを中央揃えにします
 * （中央揃えにしない列は、問題文の表と同じく、最低限の幅を取って折り返す）。
 *
 * @param table トレース表
 * @returns 中央揃えにする列の番号（0 から数える）の配列
 */
export function centeredTraceColumns(table: TraceTable): number[] {
  const columns: number[] = [];
  for (let c = 0; c < table.head.length; c++) {
    /*
      文字数は Array.from(文字列).length で数えます。
      文字列の .length は、絵文字などを2と数えることがあるためです（UTF-16 という文字の表し方のしくみ）。
      行によってセルの数が足りないときは、空の文字として扱います。
    */
    const allShort = table.rows.every((row) => Array.from(row[c] ?? "").length <= SHORT_CELL_MAX);
    if (allShort) columns.push(c);
  }
  return columns;
}

/**
 * トレース表を、問題文の表と同じ部品で表示できる TableBlock に直す。
 *
 * @param table トレース表（caption・head・rows）
 * @returns BlockView に渡せる表のブロック
 */
export function traceTableToBlock(table: TraceTable): TableBlock {
  return {
    t: "table",
    // caption が空の文字のときは、表の題を出さない（BlockView は caption があるときだけ出す）
    ...(table.caption ? { caption: table.caption } : {}),
    head: table.head,
    rows: table.rows,
    center: centeredTraceColumns(table),
  };
}
