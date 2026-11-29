"use client";
/*
  ================================================================
  AmplifyClient：ブラウザ側で Amplify を使えるようにする部品
  ================================================================
  すべての画面の外側（src/app/layout.tsx）に置きます。ここでしていること：

    Amplify.configure … バックエンドの接続先（amplify_outputs.json）を Amplify に教える

  ログイン状態は、src/lib/use-auth-status.ts の useAuthStatus で、どの部品からでも読めます。

  ■ 2026-11-18 の変更（性能の見直し）
    以前はここで Amplify UI（@aws-amplify/ui-react）の Authenticator.Provider で全体を包み、
    ログイン画面の文言の日本語化もしていました。Amplify UI は大きなライブラリ（gzip 後で約100KB）で、
    ここに書くと、すべてのページがそれを読み込むことになるため、ログイン画面（src/app/login/LoginScreen.tsx）へ移しました。

  AWS AI のアプリはバックエンドを持たず、基本情報のアプリのバックエンド（Cognito・Lambda）を使います。
  そのため amplify_outputs.json は、手元では基本情報の sandbox が作ったもの（apps/fe/amplify_outputs.json）を
  `npm run outputs:sandbox` でコピーし、Amplify Hosting では `npx ampx generate outputs` で作ります（MX-9）。
  amplify_outputs.json は `npx ampx sandbox`（開発）や Amplify Hosting（本番）が作るファイルで、
  Git には入れていません。中身はテーブル名やログインのしくみの ID で、秘密の情報は入っていません
  （ブラウザに渡しても問題ないもの）。

  "use client" にしているのは、Amplify の設定やログイン状態が、ブラウザで使うものだからです。

  ■ 基本情報のアプリ（apps/fe）からのコピー（2026-11-29 MX-7 後半）
    AWS AI のアプリも、基本情報と同じ Cognito のアカウントでログインします（docs/spec/10-multi-exam.md 2-3）。
    このファイルは apps/fe の同じ名前のファイルをコピーして、AWS AI 用に少しだけ直したものです。
    共通の部品（packages/）にまとめると、基本情報の画面にも手が入るため、今回はコピーにしました。
    片方を直すときは、もう片方も同じように直してください（まとめるかどうかは、あとで決める）。
*/

import { setupSharedAuthCookie } from "@study-shiken/ui/auth-cookie";
import { Amplify } from "aws-amplify";
import type { ReactNode } from "react";

import outputs from "../../amplify_outputs.json";

/*
  ファイルが読み込まれたときに1回だけ設定します（部品が表示されるたびに設定し直さないように、部品の外に書く）。
  ssr: true … ログイン情報を Cookie にも保存する設定。M2 では使わないが、あとでサーバー側の処理
  （サーバーコンポーネント）からログイン状態を読むときに必要になるので、最初から有効にしておく
*/
Amplify.configure(outputs, { ssr: true });
/*
  ログインの記録（cookie）を、スタディしけんのサイトどうしで共有する（2026-11-29。docs/spec/10-multi-exam.md 9-11）。
  本番（*.study-shiken.com）のときだけ cookie の Domain を .study-shiken.com にして、入口・基本情報・AWS AI の
  どこでログインしても、ほかのサイトでもログインしたままにします。dev や手元では何もしません（packages/ui/src/auth-cookie.ts の説明）。
*/
setupSharedAuthCookie();

/**
 * 子の部品（画面全体）をそのまま表示する。
 * 中身は何もしませんが、この部品を layout.tsx で使うことで、どの画面を開いても、このファイルが
 * ブラウザで読み込まれ、上の Amplify.configure が動くようにしています（以前と同じ置き場所・同じ順番）。
 */
export function AmplifyClient({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
