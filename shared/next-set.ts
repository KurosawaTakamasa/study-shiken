/*
  ================================================================
  次の回を決める（結果画面の「次の回を解く」と、セット一覧の「次に解く回」に使う）
  ================================================================
  2026-11-26 の使いやすさの改善で作りました。
  以前の結果画面には「もう一度解く」と「一覧へ」しかなく、続けて次の回を解きたい人は、
  一覧に戻って次の回を探す必要がありました。そこで、同じモード（模擬試験なら模擬試験）の
  「番号が1つ大きい回」へのリンクを出します。

  画面にもサーバーにも関係しない「純粋な関数」（同じ引数なら必ず同じ結果を返す関数）なので、
  shared/ に置いて単体テストで確かめます。セットの一覧は、呼び出す側（結果のページ）が sets.json から渡します。
*/

import type { ExamMode } from "./grading";

/** 次の回を決めるのに使う、セットの最小限の情報（sets.json の1件の一部） */
export type SetRef = {
  id: string; //     セットの ID（"mock-01" など）
  mode: ExamMode; // "mock"（模擬試験）か "practice"（練習）
  number: number; // 第何回か
  title: string; //  画面に出す名前（「模擬試験 第2回」など）
};

/**
 * 今解いた回の、次の回を返す。
 *
 * ID の文字（"mock-01" の "01"）を足し算して作らないのは、ID の形が変わったときや、
 * 番号が飛んでいる（ある回を取り下げた）ときに、存在しない回へのリンクを作ってしまわないためです。
 * 一覧の中から「同じモードで、番号が今の回より大きいもののうち、いちばん小さいもの」を探します。
 *
 * @param setId 今解いた回の ID
 * @param sets すべてのセット
 * @returns 次の回。今の回が一覧にないとき・最後の回のときは null
 */
export function nextSet(setId: string, sets: readonly SetRef[]): SetRef | null {
  const current = sets.find((s) => s.id === setId);
  if (!current) return null;
  const later = sets
    .filter((s) => s.mode === current.mode && s.number > current.number)
    .sort((a, b) => a.number - b.number);
  return later[0] ?? null;
}

/**
 * セット一覧で目立たせる「次に解く回」を返す（2026-11-27 の使いやすさの改善 B）。
 *
 * 一覧の並び（第1回から）の中で、まだ解いていない最初の回を選びます。
 * 「最後に解いた回の次」にしないのは、第1・2・5回を解いた人に第6回を勧めて、
 * 抜けている第3・4回が埋もれてしまわないようにするためです。
 * どの回が解けるか（ゲストは模擬試験の第4回からログインが必要、など）はここでは見ません。
 * ログインが必要な回なら、一覧のカードの「ログインが必要（無料）」の印で分かるからです。
 *
 * @param orderedIds 一覧に並べる順（第1回から）のセットの ID
 * @param takenIds 前回の結果がある（一度は解いた）セットの ID
 * @returns まだ解いていない最初の回の ID。すべて解いていれば null
 */
export function firstUntakenSet(
  orderedIds: readonly string[],
  takenIds: readonly string[],
): string | null {
  // Set ＝ 重なりのない値の集まり。has で「入っているか」をすばやく確かめられる
  const taken = new Set(takenIds);
  return orderedIds.find((id) => !taken.has(id)) ?? null;
}
