/*
  ================================================================
  解答中のセッション（1回分の受験の途中の状態）と、時間の計算
  ================================================================
  解答画面が使う「残り時間」「時間切れか」「未解答の問題」などの計算をまとめています。
  画面から切り離した純粋な関数なので、exam-session.test.ts で単体テストしています。

  残り時間は「終了時刻（deadline）− 今の時刻」で計算します。
  「1秒ごとに残り時間から1を引く」やり方だと、ブラウザのタブが裏に回ったときに
  タイマーが間引かれて、本当の時間とずれてしまうからです（docs/spec/03-features.md 2-2）。
  画面を閉じている間も時間は進み、再開したときには、その分だけ残り時間が減っています。

  M1 では、ゲストの途中の状態をブラウザの localStorage に保存します。
  M2 以降、ログインしている人はサーバーの ExamSession に保存し、締め切りもサーバーで確かめます。
*/

import type { Choice } from "./types/question";

/** 選べる試験時間（分）。null は「制限なし」。標準の時間はセットごとに決まっている */
export const TIME_OPTIONS = [15, 25, 30, 50, 100, null] as const;

/** 残り時間が、この時間（ミリ秒）以下になったら、表示を目立たせる（残り5分） */
export const WARNING_MS = 5 * 60 * 1000;

/** 解答中のセッション（localStorage に保存する形） */
export type ExamSession = {
  version: 1; //                保存の形を変えたときに、古い形を見分けるための番号
  sessionId: string;
  setId: string;
  startedAt: number; //          開始した時刻（1970年からのミリ秒。Date.now() の値）
  deadline: number | null; //    終了時刻（同じくミリ秒）。制限なしなら null
  answers: (Choice | null)[]; // 問題ごとに選んだ答え（未解答は null）
  flags: boolean[]; //           問題ごとの見直しチェック（付箋）
  current: number; //            今開いている問題の番号（0から）
};

/**
 * 新しいセッションを作る。
 *
 * @param sessionId セッションのID（推測されにくいランダムな値）
 * @param setId セットのID
 * @param questionCount 問題数
 * @param minutes 試験時間（分）。null なら制限なし
 * @param now 今の時刻（ミリ秒）。テストで時刻を決められるように、引数で受け取る
 */
export function createSession(
  sessionId: string,
  setId: string,
  questionCount: number,
  minutes: number | null,
  now: number,
): ExamSession {
  return {
    version: 1,
    sessionId,
    setId,
    startedAt: now,
    deadline: minutes === null ? null : now + minutes * 60 * 1000,
    answers: Array(questionCount).fill(null),
    flags: Array(questionCount).fill(false),
    current: 0,
  };
}

/**
 * 残り時間（ミリ秒）を返す。0 より小さくはしない。制限なしなら null。
 *
 * @param deadline 終了時刻（ミリ秒）。null なら制限なし
 * @param now 今の時刻（ミリ秒）
 */
export function remainingMs(deadline: number | null, now: number): number | null {
  if (deadline === null) return null;
  return Math.max(0, deadline - now);
}

/** 時間切れかどうか（制限なしなら、いつまでも false） */
export function isTimeUp(deadline: number | null, now: number): boolean {
  return deadline !== null && now >= deadline;
}

/**
 * 残り時間を「1:39:59」や「4:59」の形の文字列にする。
 * 秒の端数は切り上げる（残り 0.5 秒を「0:00」と出して、まだ時間があるのに終わったように見せないため）。
 *
 * @param ms 残り時間（ミリ秒）
 */
export function formatRemaining(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/**
 * かかった時間（秒）を返す。制限時間があれば、それを上限にする
 * （時間切れのあとに提出されても、制限時間より長くはしない）。
 */
export function elapsedSec(session: Pick<ExamSession, "startedAt" | "deadline">, now: number): number {
  const end = session.deadline === null ? now : Math.min(now, session.deadline);
  return Math.max(0, Math.round((end - session.startedAt) / 1000));
}

/** 未解答の問題番号（1から）の一覧 */
export function unansweredNumbers(answers: (Choice | null)[]): number[] {
  return answers.flatMap((a, i) => (a === null ? [i + 1] : []));
}

/** 見直しチェックが付いている問題番号（1から）の一覧 */
export function flaggedNumbers(flags: boolean[]): number[] {
  return flags.flatMap((f, i) => (f ? [i + 1] : []));
}

/**
 * 秒数を「12分34秒」「1時間2分3秒」の形にする（結果画面の「かかった時間」）。
 */
export function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0 ? `${h}時間${m}分${s}秒` : `${m}分${s}秒`;
}

/**
 * 解答ボタンを押したときの、新しい解答の一覧を返す（M5）。
 * 本番の CBT と同じく、選んでいる記号をもう一度押すと、選択を取り消して未解答に戻す。
 * 別の記号を押したときは、その記号に選び直す。
 *
 * @param answers 今の解答の一覧（未解答は null）
 * @param index 押した問題の位置（0から）
 * @param choice 押した記号（ア・イ…）
 * @returns 新しい解答の一覧（元の配列は変えない）
 */
export function toggleAnswer(answers: (Choice | null)[], index: number, choice: Choice): (Choice | null)[] {
  return answers.map((a, i) => (i !== index ? a : a === choice ? null : choice));
}
