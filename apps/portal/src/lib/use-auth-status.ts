"use client";
/*
  ================================================================
  useAuthStatus：ログイン状態（ログイン中か・ゲストか）を読む小さなフック
  ================================================================
  ヘッダーの「マイページ・ログアウト」の表示や、マイページの「ログインの案内か、試験ごとの状況か」の出し分けに使います。

  ■ なぜ自分で作るのか（2026-11-18 の性能の見直し）
    以前は Amplify UI（@aws-amplify/ui-react）の Authenticator.Provider と useAuthenticator で
    ログイン状態を読んでいました。ところが Amplify UI は、ログイン画面の部品一式（入力欄・ボタン・
    状態を管理するしくみ）をまとめて持つ大きなライブラリで、gzip 後でも約100KB あります。
    それをヘッダー（すべての画面に出る）から読み込んでいたため、トップページや記事など、
    ログイン画面を使わないページでも、毎回その分の JavaScript を読み込んでいました。
    ログイン状態を知るだけなら、aws-amplify/auth の getCurrentUser と、ログイン・ログアウトの
    知らせ（Hub）だけで足りるので、このフックに置き換えました。
    Amplify UI は、ログイン画面（/login の LoginScreen.tsx）だけで読み込みます。

  ■ 返す値（以前の useAuthenticator の authStatus と同じ3つ）
    "configuring"     … まだ確かめている途中（サーバーで HTML を作るときと、ブラウザの最初の表示もこれ）
    "authenticated"   … ログイン中
    "unauthenticated" … ゲスト（ログインしていない）

  ■ しくみ
    1. 最初に使われたときに1回だけ、getCurrentUser（今ログインしている人を返す関数。
       ログインしていなければエラーになる）で、ログイン中かどうかを確かめます。
    2. Hub.listen("auth", …) で、ログイン・ログアウトの「知らせ」を受け取ります。
       Hub ＝ Amplify の「掲示板」のようなしくみで、ログインが終わると "signedIn"、
       ログアウトすると "signedOut" という知らせが流れます。ログイン画面の Authenticator で
       ログインしたときも、この知らせが流れるので、ヘッダーの表示がすぐに切り替わります。
    3. 状態は、このファイルの中の変数（status）に1つだけ持ち、すべての部品で共有します。
       部品からは useSyncExternalStore（React の外にある値を、部品から読むためのフック）で読みます。
       値が変わると、読んでいる部品がすべて描き直されます。

  "use client" にしているのは、ログイン状態がブラウザで使うものだからです。

  ■ AWS AI のアプリ（apps/aif）からのコピー（2026-11-29 入口のログイン。docs/spec/10-multi-exam.md 9-11）
    入口のサイトも、基本情報・AWS AI と同じ Cognito のアカウントでログインします。
    このファイルは apps/aif の同じ名前のファイル（もとは apps/fe のもの）をコピーしたものです（コメントを少し直したほかは同じ）。
    片方を直すときは、ほかのアプリの同じファイルも同じように直してください（まとめるかどうかは、あとで決める）。
*/

import { getCurrentUser, signOut } from "aws-amplify/auth";
import { Hub } from "aws-amplify/utils";
import { useSyncExternalStore } from "react";

/** ログイン状態（確かめている途中・ログイン中・ゲスト） */
export type AuthStatus = "configuring" | "authenticated" | "unauthenticated";

/*
  ここから下の変数は、モジュール（このファイル）に1つだけある値です。
  部品ごとに持つと、ヘッダーと本文で別々に getCurrentUser を呼ぶことになり、むだなので、まとめて1つにしています。
*/
let status: AuthStatus = "configuring";
/** 状態が変わったときに呼ぶ関数（useSyncExternalStore が登録する） */
const listeners = new Set<() => void>();
/** 確かめるしくみ（getCurrentUser と Hub.listen）を、もう動かしたか */
let started = false;
/** Hub の知らせを1回でも受け取ったか（最初の確認より、知らせのほうが新しい情報なので優先する） */
let gotHubEvent = false;

/**
 * 状態を変えて、読んでいる部品に知らせる。
 *
 * @param next 新しい状態
 */
function setStatus(next: AuthStatus): void {
  if (status === next) return; // 同じ値なら描き直す必要がない
  status = next;
  for (const listener of listeners) listener();
}

/**
 * 確かめるしくみを動かす（最初の1回だけ）。
 * Amplify.configure（AmplifyClient.tsx）のあとに動かす必要があるので、ファイルを読み込んだときではなく、
 * 部品が最初に状態を読みに来たとき（subscribe）に動かします。
 */
function start(): void {
  if (started) return;
  started = true;

  /*
    ログイン・ログアウトの知らせを受け取る。
    取り消し（Hub.listen が返す関数）は呼びません。このフックはアプリが開いている間ずっと使うためです。
    受け取る知らせは、以前使っていた Amplify UI の Authenticator.Provider と同じ2つ（signedIn・signedOut）にして、
    表示の切り替わり方が以前と変わらないようにしています。
  */
  Hub.listen("auth", ({ payload }) => {
    switch (payload.event) {
      case "signedIn":
        gotHubEvent = true;
        setStatus("authenticated");
        break;
      case "signedOut":
        gotHubEvent = true;
        setStatus("unauthenticated");
        break;
    }
  });

  /*
    今ログインしているかを確かめる。
    async/await の代わりに then（成功したとき）と、2つめの関数（失敗したとき）で結果を受け取っています。
    確かめている間に Hub の知らせが届いていたら、そちらのほうが新しいので、この結果は使いません。
  */
  getCurrentUser().then(
    () => {
      if (!gotHubEvent) setStatus("authenticated");
    },
    () => {
      if (!gotHubEvent) setStatus("unauthenticated");
    },
  );
}

/**
 * 部品が「値が変わったら知らせて」と登録する関数（useSyncExternalStore の1つめの引数）。
 * export しているのは単体テスト（基本情報のアプリの use-auth-status.test.ts）から呼ぶためです。画面の部品からは useAuthStatus を使います。
 *
 * @param listener 値が変わったときに呼ぶ関数
 * @returns 登録を取り消す関数（部品が画面から消えるときに React が呼ぶ）
 */
export function subscribeAuthStatus(listener: () => void): () => void {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * 今のログイン状態の値をそのまま返す（useSyncExternalStore の2つめの引数）。
 * これも単体テストから値を確かめるために export しています。
 *
 * @returns 今のログイン状態
 */
export function getAuthStatusSnapshot(): AuthStatus {
  return status;
}

/**
 * 今のログイン状態を返すフック。
 *
 * @returns "configuring"（確かめている途中）・"authenticated"（ログイン中）・"unauthenticated"（ゲスト）
 */
export function useAuthStatus(): AuthStatus {
  return useSyncExternalStore(
    subscribeAuthStatus,
    getAuthStatusSnapshot, // ブラウザで使う値
    /*
      サーバーで HTML を作るとき・ブラウザの最初の表示（ハイドレーション）で使う値。
      サーバーにはログイン情報がないので、いつも「確かめている途中」にします。
      こうすると、サーバーとブラウザの最初の表示が食い違わない（食い違うと React が「ハイドレーションのずれ」のエラーを出す）。
    */
    () => "configuring",
  );
}

/**
 * ログアウトする。
 * 終わると Hub に "signedOut" の知らせが流れ、useAuthStatus を使っている部品が「ゲスト」の表示に変わります。
 *
 * @returns ログアウトの処理が終わると解決する Promise（失敗しても例外は投げない）
 */
export async function signOutUser(): Promise<void> {
  try {
    await signOut();
  } catch {
    /*
      通信の失敗などでログアウトの処理が失敗したときは、"signedOut" の知らせが流れないので、表示はそのままです
      （以前使っていた Amplify UI の Authenticator.Provider も同じ動き）。
      ボタンを押した側でエラーの画面にならないよう、ここで例外を止めます。
    */
  }
}
