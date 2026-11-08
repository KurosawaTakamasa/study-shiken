/*
  ================================================================
  解答の締め切り（猶予つき）の判定 ── サーバー側（Lambda）で使う
  ================================================================
  docs/spec/02-data-model.md 2-7 のとおりに作り、session-time.test.ts で単体テストしています。

  時間切れの自動提出は、通信の遅れで、終了時刻（deadline）を少し過ぎてからサーバーに届きます。
  deadline を過ぎた提出をすべて拒否すると、時間いっぱい解いた人の結果が消えてしまいます。
  そこで、次のように決めています。

    締め切り ＝ deadline ＋ 猶予（30秒）

    途中保存（saveSession）  … 締め切りまでは受け付け、過ぎたら拒否する
    提出（submitAttempt）    … 締め切りまでに届いたら、送られた解答で採点する
                                 過ぎてから届いたら、拒否はせず、送られた解答は使わずに
                                 「サーバーに保存済みの解答」で採点する
                                 （時間切れのあとに解答を書き換えられないようにするため）
    2回目の提出               … 拒否する

  ブラウザ側の時間の計算（shared/exam-session.ts）とは別のファイルにしています。
  こちらは「サーバーの時刻」で判定するためのもので、利用者がブラウザの時計を進めたり戻したりしても、
  結果が変わらないようにするのが目的です。
*/

import type { Choice } from "./types/question";

/** 締め切りの猶予（秒）。deadline からこの秒数までに届いた提出は、送られた解答で採点する */
export const SUBMIT_GRACE_SEC = 30;

/** セッションの状態（ExamSession.status と同じ） */
export type SessionStatus = "in_progress" | "submitted";

/**
 * 締め切り（deadline ＋ 猶予）を過ぎているか。
 *
 * @param deadline 終了時刻（ISO 形式の文字列）。「制限なし」なら null で、いつまでも過ぎない
 * @param now 今の時刻（サーバーの時刻）
 * @returns 過ぎていれば true。締め切りちょうどは「まだ過ぎていない」とする
 */
export function isPastCutoff(deadline: string | null, now: Date): boolean {
  if (deadline === null) return false;
  const cutoff = Date.parse(deadline) + SUBMIT_GRACE_SEC * 1000;
  return now.getTime() > cutoff;
}

/**
 * 途中保存を受け付けてよいか。
 *
 * @param status セッションの状態
 * @param deadline 終了時刻（null なら制限なし）
 * @param now 今の時刻
 * @returns 受け付けてよければ true（解答中で、締め切りを過ぎていない）
 */
export function canSave(status: SessionStatus, deadline: string | null, now: Date): boolean {
  return status === "in_progress" && !isPastCutoff(deadline, now);
}

/** 提出のときに「どの解答で採点するか」を決めた結果 */
export type SubmitDecision =
  | { ok: false; reason: "already-submitted" } //                    2回目の提出（拒否）
  | { ok: true; answers: (Choice | null)[]; late: boolean }; // late ＝ 締め切りを過ぎて届いた

/**
 * 提出を受けて、採点に使う解答を決める。
 *
 * @param session サーバーに保存されているセッション（状態・終了時刻・保存済みの解答）
 * @param sent 提出と一緒に送られてきた解答。送られなかった（再開時の自動提出など）なら undefined
 * @param now 今の時刻（サーバーの時刻）
 * @returns 採点に使う解答と、締め切りを過ぎていたか。すでに提出済みなら ok: false
 */
export function decideSubmission(
  session: { status: SessionStatus; deadline: string | null; answers: (Choice | null)[] },
  sent: (Choice | null)[] | undefined,
  now: Date,
): SubmitDecision {
  if (session.status === "submitted") return { ok: false, reason: "already-submitted" };

  const late = isPastCutoff(session.deadline, now);
  // 締め切りを過ぎていたら、送られた解答は使わない。送られていないときも保存済みの解答を使う
  const answers = !late && sent !== undefined ? sent : session.answers;
  return { ok: true, answers, late };
}

/**
 * かかった時間（秒）を、サーバーの時刻で計算する。
 * 制限時間があれば、それを上限にする（猶予の間に届いた提出でも、制限時間より長くしない）。
 *
 * @param startedAt 開始した時刻（ISO 形式。startSession がサーバーの時刻で決めたもの）
 * @param minutes 試験時間（分）。制限なしなら null
 * @param submittedAt 提出を受け付けた時刻
 * @returns かかった時間（秒、0 以上の整数）
 */
export function serverDurationSec(startedAt: string, minutes: number | null, submittedAt: Date): number {
  const sec = Math.round((submittedAt.getTime() - Date.parse(startedAt)) / 1000);
  const capped = minutes === null ? sec : Math.min(sec, minutes * 60);
  return Math.max(0, capped);
}
