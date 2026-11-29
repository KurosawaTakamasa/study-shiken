"use client";
/*
  ================================================================
  AmplifyClient：ブラウザ側で Amplify を使えるようにする部品（入口のサイト。2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  すべての画面の外側（src/app/layout.tsx）に置きます。ここでしていること：

    Amplify.configure      … バックエンドの接続先（amplify_outputs.json）を Amplify に教える
    setupSharedAuthCookie  … ログインの記録（cookie）を、スタディしけんのサイトどうしで共有する設定
                             （packages/ui/src/auth-cookie.ts。study-shiken.com のときだけ効く）

  ログイン状態は、src/lib/use-auth-status.ts の useAuthStatus で、どの部品からでも読めます。

  ■ 入口のアプリのバックエンド
    入口のアプリはバックエンドを持たず、AWS AI のアプリと同じく、基本情報のアプリのバックエンド（Cognito・Lambda）を使います。
    そのため amplify_outputs.json は、手元では基本情報の sandbox が作ったもの（apps/fe/amplify_outputs.json）を
    `npm run outputs:sandbox` でコピーし、Amplify Hosting では `npx ampx generate outputs` で作ります（リポジトリのいちばん上の amplify.yml）。
    amplify_outputs.json は Git には入れていません。中身はテーブル名やログインのしくみの ID で、秘密の情報は入っていません
    （ブラウザに渡しても問題ないもの）。

  "use client" にしているのは、Amplify の設定やログイン状態が、ブラウザで使うものだからです。

  ■ AWS AI のアプリ（apps/aif）からのコピー
    このファイルは apps/aif の同じ名前のファイルをコピーして、入口用に少しだけ直したものです
    （cookie の共有の設定を足した）。片方を直すときは、もう片方も同じように直してください。
*/

import { Amplify } from "aws-amplify";
import type { ReactNode } from "react";

import { setupSharedAuthCookie } from "@study-shiken/ui/auth-cookie";

import outputs from "../../amplify_outputs.json";

/*
  ファイルが読み込まれたときに1回だけ設定します（部品が表示されるたびに設定し直さないように、部品の外に書く）。
  ssr: true … ログイン情報を Cookie に保存する設定。
  そのすぐあとに setupSharedAuthCookie を呼び、cookie の置き場所を「.study-shiken.com で共有する cookie」に差しかえます。
  順番が大事です。Amplify.configure の ssr: true は、ログイン情報の置き場所を「このサイトだけの cookie」に決めるので、
  先に setupSharedAuthCookie を呼ぶと、その設定が上書きされてしまうためです。
*/
Amplify.configure(outputs, { ssr: true });
setupSharedAuthCookie();

/**
 * 子の部品（画面全体）をそのまま表示する。
 * 中身は何もしませんが、この部品を layout.tsx で使うことで、どの画面を開いても、このファイルが
 * ブラウザで読み込まれ、上の Amplify.configure が動くようにしています。
 *
 * @param props.children 画面全体
 * @returns children をそのまま返す
 */
export function AmplifyClient({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
