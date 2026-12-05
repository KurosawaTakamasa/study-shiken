"use client";
/*
  ================================================================
  useAuthStatus：ログイン状態（ログイン中か・ゲストか）を読む小さなフック（Cloudflare 移行の CF-6）
  ================================================================
  ヘッダーの「マイページ・ログアウト」の表示、開始画面の分岐などに使います。
  以前は各アプリの src/lib/use-auth-status.ts が Amplify の getCurrentUser と Hub で読んでいました。
  それを、新しいログインのしくみ（Better Auth。auth-client.ts）で読む形にして、3つのアプリで共通にしました。
  返す値と関数の名前は以前と同じなので、使う側の部品は import の先を替えるだけで済みます。

  ■ 返す値
    "configuring"     … まだ確かめている途中（サーバーで HTML を作るときと、ブラウザの最初の表示もこれ）
    "authenticated"   … ログイン中
    "unauthenticated" … ゲスト（ログインしていない）

  ■ しくみ
    1. 最初に使われたときに1回だけ、getSessionUser（/api/auth/get-session）で、ログイン中かどうかを確かめます。
    2. ログイン・ログアウトが終わると、auth-client.ts が window に "study-shiken:auth" の出来事を流すので、
       受け取ったら確かめ直します（ほかのタブでのログアウトなどは、画面を開き直したときに反映されます）。
    3. 状態は、このファイルの中の変数（status）に1つだけ持ち、すべての部品で共有します。
       部品からは useSyncExternalStore（React の外にある値を、部品から読むためのフック）で読みます。

  ここで分かるのは「画面の出し分け」のためのログイン状態だけです。本当に使ってよいかは、API が毎回確かめます（CLAUDE.md のルール2）。
*/

import { useSyncExternalStore } from "react";

import { setHomeMember } from "../display-prefs";
import { AUTH_EVENT, getSessionUser, signOut, type SessionUser } from "./auth-client";

/** ログイン状態（確かめている途中・ログイン中・ゲスト） */
export type AuthStatus = "configuring" | "authenticated" | "unauthenticated";

let status: AuthStatus = "configuring";
/** 最後に確かめた利用者（ゲストなら null） */
let user: SessionUser | null = null;
const listeners = new Set<() => void>();
let started = false;
/** 確かめ直した回数（古い確かめの結果が、新しい結果を上書きしないように使う） */
let generation = 0;

/** 状態を変えて、読んでいる部品に知らせる */
function setStatus(next: AuthStatus): void {
  if (status === next) return;
  status = next;
  for (const listener of listeners) listener();
}

/** ログイン中かどうかを確かめ直す */
function refresh(): void {
  const mine = ++generation;
  getSessionUser().then(
    (u) => {
      if (mine !== generation) return; // もっと新しい確かめが始まっている
      user = u;
      setStatus(u ? "authenticated" : "unauthenticated");
    },
    () => {
      // 通信の失敗などで確かめられないときは、ゲストとして表示する（ログインが要る操作は API が断る）
      if (mine !== generation) return;
      user = null;
      setStatus("unauthenticated");
    },
  );
}

/** 確かめるしくみを動かす（最初の1回だけ） */
function start(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener(AUTH_EVENT, refresh);
  refresh();
}

/**
 * 部品が「値が変わったら知らせて」と登録する関数（useSyncExternalStore の1つめの引数）。
 *
 * @param listener 値が変わったときに呼ぶ関数
 * @returns 登録を取り消す関数
 */
export function subscribeAuthStatus(listener: () => void): () => void {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 今のログイン状態の値をそのまま返す（useSyncExternalStore の2つめの引数） */
export function getAuthStatusSnapshot(): AuthStatus {
  return status;
}

/** 最後に確かめた利用者（ゲスト・確かめる前は null）。管理者のメニューを出すかなど、画面の出し分けだけに使う */
export function getCurrentSessionUser(): SessionUser | null {
  return user;
}

/**
 * 今のログイン状態を返すフック。
 *
 * @returns "configuring"・"authenticated"・"unauthenticated"
 */
export function useAuthStatus(): AuthStatus {
  return useSyncExternalStore(
    subscribeAuthStatus,
    getAuthStatusSnapshot,
    // サーバーで HTML を作るとき・最初の表示では、いつも「確かめている途中」にする（サーバーとブラウザの表示が食い違わないように）
    () => "configuring",
  );
}

/**
 * ログアウトする（失敗しても例外は投げない）。終わると表示がゲストに切り替わる。
 */
export async function signOutUser(): Promise<void> {
  await signOut();
  /*
    「この端末で前にログインしていた」印（ss-home-member。トップの「あなたの欄」を上に出すための印）も消す。
    残っていると、ログアウトしたあとに開いたトップで、一瞬だけログインした人の並びの骨組みが出てしまうため。
  */
  setHomeMember(false);
}
