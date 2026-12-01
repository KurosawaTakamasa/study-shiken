/*
  ================================================================
  次に解く回を決める（結果の画面の「次の回を解く」ボタン）── AWS 認定 CLF・SAA で共通
  ================================================================
  AWS AI（packages/aif-core/src/next-set.ts）と同じ考え方です。結果を見た人が、一覧に戻らずに次の回へ進めるようにします。
  ゲストには、ゲストが解ける回（guest-access.ts）の中から次を選びます。解けない回を勧めても、
  開いた先で「ログインしてください」と言われるだけだからです。
  ここで決めるのは「どのボタンを出すか」だけで、本当に解けるかどうかはサーバー側が確かめます。
*/

import type { ExamSpec } from "./exam-spec";
import { canGuestTake } from "./guest-access";
import type { CertSet } from "./sets";

/** 次の回を決めるのに使う、回の項目（ID・種類・分野・番号・名前だけ） */
export type SetRef = Pick<CertSet, "id" | "mode" | "domain" | "number" | "title">;

/**
 * 今の回の次に解く回を返す。
 *
 * 並び順：
 *   模擬試験 … 同じ模擬試験の、番号の大きい回（第1回 → 第2回 → 第3回）
 *   練習     … まず同じ分野の次の番号の回。その分野の最後まで来たら、次の分野の回（分野1 → 2 → 3 → 4）
 *
 * @param spec 試験の設定（ゲストの範囲に使う）
 * @param currentId 今解いた回の ID
 * @param sets すべての回
 * @param guest ゲストなら true（ゲストが解ける回だけから選ぶ）
 * @returns 次の回。なければ（最後の回・ゲストが解ける回がもうない・知らない ID）null
 */
export function nextSetFor(spec: ExamSpec, currentId: string, sets: readonly SetRef[], guest: boolean): SetRef | null {
  const current = sets.find((s) => s.id === currentId);
  if (!current) return null;
  // 並べ替えに使う値（練習は「分野 → 番号」、模擬試験は番号だけ）
  const order = (s: SetRef) => (s.domain ?? 0) * 1000 + s.number;
  const candidates = sets
    .filter((s) => s.mode === current.mode && order(s) > order(current))
    .filter((s) => !guest || canGuestTake(spec, s))
    .sort((a, b) => order(a) - order(b));
  return candidates[0] ?? null;
}
