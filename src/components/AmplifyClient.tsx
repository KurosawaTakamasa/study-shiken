"use client";
/*
  ================================================================
  AmplifyClient：ブラウザ側で Amplify を使えるようにする部品
  ================================================================
  すべての画面の外側（src/app/layout.tsx）に置きます。ここでしていること：

    1. Amplify.configure … バックエンドの接続先（amplify_outputs.json）を Amplify に教える
    2. ログイン画面の文言を日本語にする（Amplify UI の翻訳を読み込む）
    3. Authenticator.Provider … ログイン状態を、どの部品からでも読めるようにする
       （ヘッダーの「ログイン中」の表示や、開始画面の分岐で使う）

  amplify_outputs.json は `npx ampx sandbox`（開発）や Amplify Hosting（本番）が作るファイルで、
  Git には入れていません。中身はテーブル名やログインのしくみの ID で、秘密の情報は入っていません
  （ブラウザに渡しても問題ないもの）。

  "use client" にしているのは、Amplify の設定やログイン状態が、ブラウザで使うものだからです。
*/

import { Authenticator, translations } from "@aws-amplify/ui-react";
import { Amplify } from "aws-amplify";
import { I18n } from "aws-amplify/utils";
import type { ReactNode } from "react";

import outputs from "../../amplify_outputs.json";

/*
  ファイルが読み込まれたときに1回だけ設定します（部品が表示されるたびに設定し直さないように、部品の外に書く）。
  ssr: true … ログイン情報を Cookie にも保存する設定。M2 では使わないが、あとでサーバー側の処理
  （サーバーコンポーネント）からログイン状態を読むときに必要になるので、最初から有効にしておく
*/
Amplify.configure(outputs, { ssr: true });
I18n.putVocabularies(translations);
I18n.setLanguage("ja");

/** 子の部品（画面全体）を、ログイン状態を共有する Provider で包む */
export function AmplifyClient({ children }: { children: ReactNode }) {
  return <Authenticator.Provider>{children}</Authenticator.Provider>;
}
