/*
  ================================================================
  解答中のセッションの決まり（締め切り・提出・かかった時間）── AWS AI プラクティショナー
  ================================================================
  ログインした人が解くときは、サーバー（Lambda startAifSession）が開始の時刻と締め切りを決めて DB に保存します。
  画面から終了時刻を受け取ると、利用者が時間を好きなだけ延ばせてしまうためです。
  考え方は基本情報（apps/fe/shared/session-time.ts）と同じです。

  ■ 締め切り（deadline ＋ 猶予30秒）
    猶予を付けるのは、時間切れの自動提出が、通信の遅れでほんの少し遅れて届くことがあるためです。
    締め切りまでに届いた提出 → 送られた解答で採点する
    過ぎてから届いた提出     → 断らずに、送られた解答は使わず、途中保存（saveAifSession）してあった解答で採点する
    すでに提出済み           → 断る（2回目の提出）

  画面にも DB にも触れない純粋な関数なので、session.test.ts で単体テストしています。
*/

import type { AnswerMap } from "./grading";

/** 締め切りの猶予（秒） */
export const SUBMIT_GRACE_SEC = 30;

/** セッションの状態 */
export type AifSessionStatus = "in_progress" | "submitted";

/**
 * 締め切り（deadline ＋ 猶予）を過ぎているか。
 *
 * @param deadline 終了時刻（ISO 形式）。時間なしなら null で、いつまでも過ぎない
 * @param now 今の時刻（サーバーの時刻）
 * @returns 過ぎていれば true
 */
export function isPastCutoff(deadline: string | null, now: Date): boolean {
  if (deadline === null) return false;
  return now.getTime() > Date.parse(deadline) + SUBMIT_GRACE_SEC * 1000;
}

/**
 * 途中保存を受け付けてよいか（解答中で、締め切りを過ぎていない）。
 *
 * @param status セッションの状態
 * @param deadline 終了時刻（null なら時間なし）
 * @param now 今の時刻
 */
export function canSave(status: AifSessionStatus, deadline: string | null, now: Date): boolean {
  return status === "in_progress" && !isPastCutoff(deadline, now);
}

/** 提出のときに「どの解答で採点するか」を決めた結果 */
export type SubmitDecision = { ok: false } | { ok: true; answers: AnswerMap; late: boolean };

/**
 * 提出を受け付けるか、どの解答で採点するかを決める。
 *
 * @param session 保存してあるセッション（状態・締め切り・途中保存の解答）
 * @param sent 送られてきた解答（形を確かめたもの）。送られていなければ undefined
 * @param now 今の時刻
 * @returns 断るなら ok: false。受け付けるなら、採点に使う解答と、締め切りを過ぎていたか
 */
export function decideSubmission(
  session: { status: AifSessionStatus; deadline: string | null; answers: AnswerMap },
  sent: AnswerMap | undefined,
  now: Date,
): SubmitDecision {
  if (session.status === "submitted") return { ok: false };
  const late = isPastCutoff(session.deadline, now);
  return { ok: true, answers: !late && sent !== undefined ? sent : session.answers, late };
}

/**
 * かかった時間（秒）を、サーバーの時刻から求める。時間のある回は、制限時間を超えない。
 *
 * @param startedAt 開始した時刻（ISO 形式）
 * @param minutes 制限時間（分）。時間なしなら null
 * @param submittedAt 提出を受け付けた時刻
 * @returns 0 以上の整数（秒）
 */
export function durationSec(startedAt: string, minutes: number | null, submittedAt: Date): number {
  const sec = Math.round((submittedAt.getTime() - Date.parse(startedAt)) / 1000);
  return Math.max(0, minutes === null ? sec : Math.min(sec, minutes * 60));
}
