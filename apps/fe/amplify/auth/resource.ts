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

import { CONTACT_EMAIL, NOREPLY_EMAIL, SITE_NAME } from "../../shared/brand";

export const auth = defineAuth({
  loginWith: {
    email: {
      verificationEmailStyle: "CODE",
      /*
        確認メールの件名と本文（名前は shared/brand.ts から読む）。
        このメールは、新しく登録するときと、マイページで登録メールアドレスを変えるとき（2026-11-29 から。入口の /mypage/account）の
        両方で送られます。Cognito では文面を1つしか設定できないので、どちらの場面でも合う文にしています（2026-11-29 開発者の決定）。
        文面を変えるだけなら、ユーザープールは作り直されません（設定の更新だけ）。
      */
      verificationEmailSubject: `【${SITE_NAME}】確認コードのお知らせ`,
      verificationEmailBody: (createCode) =>
        `${SITE_NAME}のメールアドレスの確認コードをお送りします。\n確認コード：${createCode()}\n\n` +
        "登録の画面、またはアカウントの設定の画面で、このコードを入力してください。\n" +
        "お心当たりがない場合は、このメールを破棄してください。\n" +
        `このメールには返信できません。お問い合わせは ${CONTACT_EMAIL} までお願いいたします。`,
    },
  },
  /*
    ■ メールの送信元（M7。2026-11-10 開発者の了承）
    何も書かないと、Cognito の標準の送信機能（送信元は no-reply@verificationemail.com、1日50通まで）で送ります。
    ここで Amazon SES の独自ドメインのアドレスを指定すると、
      - 送信元が noreply@study-shiken.com になり、DKIM の署名で迷惑メールに入りにくくなる
      - 1日に送れる数が、SES のアカウントの上限（1日5万通）まで増える
    SES のドメインの検証は済んでいます（同じリージョン ap-northeast-1）。
    最初のデプロイのときに、Cognito が SES で送るための「サービスリンクロール」
    （AWS が管理する Cognito 専用の権限。AWSServiceRoleForAmazonCognitoIdpEmailService）が、アカウントに1つ作られます。
  */
  senders: {
    email: {
      fromEmail: NOREPLY_EMAIL,
      fromName: SITE_NAME,
      replyTo: CONTACT_EMAIL,
    },
  },
  groups: ["admin"],
});
