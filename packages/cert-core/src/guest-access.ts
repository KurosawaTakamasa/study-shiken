/*
  ================================================================
  ゲスト（ログインしていない人）が解ける回の決まり（AWS 認定 CLF・SAA で共通）
  ================================================================
  AWS AI と同じく、アカウントがなくても解けるのは
    模擬試験の第1回 と、分野別の練習の各分野の第1回
  だけです（docs/spec/13-aws-clf-saa.md 3-2。数は試験の設定の guestSetLimit）。ゲストの結果は記録しません。
  それより後の回と1問ずつのモードは、ログインすると使えます（登録は無料）。

  ■ どこで使うか
    - サーバー側（画面のアプリのサーバーアクション・Lambda）… ゲストに、範囲の外の回の問題を返さない・採点しない
    - 画面（回の一覧の印）                                   … 「登録なしで解ける」「ログインが必要」を見せる
    画面の表示は開発者ツールで書き換えられるので、本当に止めるのはサーバー側です（CLAUDE.md の「絶対に守るルール」2）。
    決まりをこの1か所に書き、両方から同じ関数を使うことで、画面とサーバーの判断が食い違わないようにしています。
*/

import type { ExamSpec } from "./exam-spec";
import type { CertSet } from "./sets";

/** ゲストが範囲の外の回を開こうとしたときのメッセージ（画面にもそのまま出せる文） */
export const GUEST_LOGIN_REQUIRED_MESSAGE = "この回は、ログインすると解けます（登録は無料です）。";

/**
 * この回を、ゲストが解けるかどうか。
 *
 * @param spec 試験の設定（guestSetLimit を使う）
 * @param set 回（種類と番号だけ使う）
 * @returns ゲストが解けるなら true
 */
export function canGuestTake(spec: ExamSpec, set: Pick<CertSet, "mode" | "number">): boolean {
  return set.number >= 1 && set.number <= spec.guestSetLimit[set.mode];
}
