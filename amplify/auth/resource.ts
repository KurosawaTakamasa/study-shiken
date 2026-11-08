/*
  ================================================================
  認証（ログイン）の設定 ── Amazon Cognito
  ================================================================
  Cognito（コグニート）は、AWS のログインのしくみです。パスワードは Cognito が安全に保管し、
  このアプリのコードやデータベースには保存しません（docs/spec/01-architecture.md のセキュリティの方針3）。

  ここで決めていること：
    - メールアドレスとパスワードでログインする
    - 登録のときに、メールで届く「確認コード」を入力してもらう（本人のメールアドレスか確かめるため）
    - パスワードを忘れたときの再設定（これも確認コードで行う。Cognito の標準の機能）
    - 管理者のグループ "admin"（誤り報告の管理画面 M10 で使う）

  ログインしていない人（ゲスト）にも、「ゲスト用の一時的な権限」が自動で作られます。
  ゲストが無料セットを解けるのは、この権限で API（getSet / submitGuestAttempt）を呼ぶためです。
*/

import { defineAuth } from "@aws-amplify/backend";

export const auth = defineAuth({
  loginWith: {
    email: {
      verificationEmailStyle: "CODE",
      // 確認メールの件名と本文。アプリ名が決まったら（要確認事項 Q1）書き換える
      verificationEmailSubject: "【科目B演習】確認コードのお知らせ",
      verificationEmailBody: (createCode) =>
        `科目B演習へのご登録ありがとうございます。\n確認コード：${createCode()}\n\n` +
        "お心当たりがない場合は、このメールを破棄してください。",
    },
  },
  groups: ["admin"],
});
