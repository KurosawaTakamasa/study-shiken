/*
  ================================================================
  次に解く回を決める（結果の画面の「次の回を解く」ボタン）── AWS AI プラクティショナー
  ================================================================
  2026-12-01 の UI の点検で作りました。基本情報のアプリ（apps/fe/shared/next-set.ts の nextSet）と同じ考え方で、
  結果を見た人が、一覧に戻らずにそのまま次の回へ進めるようにします。

  ■ ゲスト（ログインしない人）のとき
    ゲストが解ける回は決まっています（guest-access.ts。模擬試験の第1回と、各分野の練習の第1回）。
    解けない回を勧めても、開いた先で「ログインしてください」と言われるだけなので、
    ゲストには「解ける回」の中から次を選びます。たとえば、分野1の練習の第1回のあとは、分野2の練習の第1回です。
    ここで決めるのは「どのボタンを出すか」だけです。本当に解けるかどうかは、サーバー側（Lambda・サーバーアクション）が確かめます。

  ログイン情報も画面も使わない「純粋な関数」なので、画面と単体テストの両方から使えます。
*/

import { canGuestTake } from "./guest-access";
import type { AifSet } from "./sets";

/** 次の回を決めるのに使う、回の項目（ID・種類・分野・番号・名前だけ） */
export type SetRef = Pick<AifSet, "id" | "mode" | "domain" | "number" | "title">;

/**
 * 今の回の次に解く回を返す。
 *
 * 並び順：
 *   模擬試験 … 同じ模擬試験の、番号の大きい回（第1回 → 第2回 → …）
 *   練習     … まず同じ分野の次の番号の回。その分野の最後まで来たら、次の分野の回（分野1 → 2 → … → 5）
 *
 * @param currentId 今解いた回の ID
 * @param sets すべての回
 * @param guest ゲストなら true（ゲストが解ける回だけから選ぶ）
 * @returns 次の回。なければ（最後の回・ゲストが解ける回がもうない・知らない ID）null
 */
export function nextSetFor(currentId: string, sets: readonly SetRef[], guest: boolean): SetRef | null {
  const current = sets.find((s) => s.id === currentId);
  if (!current) return null;
  // 並べ替えに使う値（練習は「分野 → 番号」、模擬試験は番号だけ）
  const order = (s: SetRef) => (s.domain ?? 0) * 1000 + s.number;
  const candidates = sets
    .filter((s) => s.mode === current.mode && order(s) > order(current))
    .filter((s) => !guest || canGuestTake(s))
    .sort((a, b) => order(a) - order(b));
  return candidates[0] ?? null;
}
