/*
  ================================================================
  解答画面の「保存先」の違いをまとめたもの（ゲスト用とログインユーザー用）
  ================================================================
  解答画面（ExamScreen）は、だれが解いているかによって、保存先と採点の API が違います。

                 セッションの保存先          採点                          結果の表示
    ゲスト       ブラウザ（localStorage）    submitGuestAttempt（保存しない）  /result/guest
    ログイン中   サーバー（ExamSession）     submitAttempt（Attempt に保存）   /result/<受験ID>

  この違いをここに閉じ込めて、ExamScreen はどちらでも同じ書き方（load・save・submit）で使えるようにしています。
  画面の部品に「ゲストなら…、ログイン中なら…」の分岐が散らばると、読みにくく、直し漏れも起きやすいためです。
*/

import { elapsedSec, type ExamSession } from "../../shared/exam-session";
import {
  fetchSet,
  getUserSession,
  isSignedIn,
  saveUserSession,
  submitGuest,
  submitUserAttempt,
} from "@/lib/api";
import {
  clearSession,
  loadSession,
  saveAttemptResult,
  saveGuestResult,
  saveLastResult,
  saveSession,
} from "@/lib/guest-storage";
import type { ExamSetForClient, GuestResult } from "@/types/exam";

/** 解答画面が使う保存先 */
export type ExamBackend = {
  kind: "guest" | "user";
  /** 途中保存（解答・見直しチェック・今の問題が変わるたびに呼ぶ）。失敗したら onSaveError を呼ぶ */
  save: (s: ExamSession) => void;
  /** 提出して採点を受け、結果画面の URL を返す */
  submit: (s: ExamSession) => Promise<string>;
};

/** 読み込みの結果 */
export type LoadedExam =
  | { status: "ok"; session: ExamSession; set: ExamSetForClient; backend: ExamBackend }
  | { status: "not-found" } //  このブラウザにも、サーバーにも、そのセッションがない（または他人のもの）
  | { status: "submitted" }; // すでに提出済み

/** 結果を保存してから、結果画面の URL を返す（ゲストとログイン中で共通の後片付け） */
function finish(setId: string, res: GuestResult, url: string): string {
  saveLastResult(setId, {
    correctCount: res.result.correctCount,
    total: res.result.total,
    score: res.result.score,
    date: res.submittedAt,
  });
  return url;
}

/** ゲスト用の保存先 */
function guestBackend(): ExamBackend {
  return {
    kind: "guest",
    save: (s) => saveSession(s),
    submit: async (s) => {
      // サーバーへ送るのは「セットID」「解答」「かかった時間」だけ。どの問題を採点するかはサーバーが決める
      const res = await submitGuest(s.setId, s.answers, elapsedSec(s, Date.now()));
      saveGuestResult(res);
      clearSession();
      return finish(s.setId, res, "/result/guest");
    },
  };
}

/**
 * ログインユーザー用の保存先。
 *
 * 途中保存は通信なので、解答を続けて押すと、保存の通信が重なります。
 * 重なった通信の届く順番が入れ替わると、古い解答で上書きされてしまうので、
 * 「1つずつ順番に送り、送っている間に変わった分は、最後の状態だけを次に送る」ようにしています。
 */
function userBackend(onSaveError: (message: string) => void): ExamBackend {
  let sending = false;
  let pending: ExamSession | null = null;

  async function flush() {
    if (sending) return;
    sending = true;
    while (pending) {
      const s = pending;
      pending = null;
      try {
        await saveUserSession(s.sessionId, s.answers, s.flags, s.current);
      } catch (e) {
        onSaveError((e as Error).message);
      }
    }
    sending = false;
  }

  return {
    kind: "user",
    save: (s) => {
      pending = s;
      void flush();
    },
    submit: async (s) => {
      pending = null; // 提出で最新の解答を送るので、残っている途中保存は送らない
      const res = await submitUserAttempt(s.sessionId, s.answers, s.flags);
      saveAttemptResult(res);
      return finish(s.setId, res, `/result/${res.attemptId}`);
    },
  };
}

/**
 * セッションと問題本文を読み込み、保存先を決める。
 *
 * まずこのブラウザ（ゲストのセッション）を見て、なければログインしていればサーバーを見ます。
 *
 * @param sessionId URL の [sessionId]
 * @param onSaveError ログインユーザーの途中保存に失敗したときに呼ぶ関数
 */
export async function loadExam(sessionId: string, onSaveError: (message: string) => void): Promise<LoadedExam> {
  const local = loadSession();
  if (local && local.sessionId === sessionId) {
    const set = await fetchSet(local.setId);
    return { status: "ok", session: local, set, backend: guestBackend() };
  }

  if (!(await isSignedIn())) return { status: "not-found" };
  const server = await getUserSession(sessionId);
  if (!server) return { status: "not-found" };
  if (server.status === "submitted") return { status: "submitted" };

  const set = await fetchSet(server.setId);
  // サーバーの形（日時は文字列）を、解答画面の形（日時はミリ秒の数）に直す
  const session: ExamSession = {
    version: 1,
    sessionId: server.id,
    setId: server.setId,
    startedAt: Date.parse(server.startedAt),
    deadline: server.deadline ? Date.parse(server.deadline) : null,
    answers: server.answers,
    flags: server.flags,
    current: Math.min(server.current, set.bodies.length - 1),
  };
  return { status: "ok", session, set, backend: userBackend(onSaveError) };
}
