/*
  Lambda 関数 passExpiryNotice の設定：3か月パックの期限のお知らせ（毎日 9:00、Asia/Tokyo）。
  処理の中身は handler.ts にあります。

  - schedule … 決まった時刻に自動で動かす設定。Amplify が EventBridge Scheduler（AWS の「決まった時刻に動かす」
    しくみ）を作ります。cron の書き方は「分 時 日 月 曜日 年」で、"0 9 * * ? *" は「毎日 9時0分」。
    timezone を Asia/Tokyo にしているので、日本の9時に動きます（指定しないと UTC の9時＝日本の18時になる）。
  - NOTICE_FROM_EMAIL … 送信元のメールアドレス。SES で検証済みのもの。個人のアドレスをリポジトリに
    書かないよう、秘密の値として渡します（独自ドメイン〈M7〉にしたら、そのドメインのアドレスにする）。
  - resourceGroupName: "data" … Entitlement のテーブルを直接読むので、データと同じまとまりに入れる。
  - 読めるテーブル、Cognito・SES の権限は amplify/backend.ts で付けます。
*/
import { defineFunction, secret } from "@aws-amplify/backend";

export const passExpiryNotice = defineFunction({
  name: "passExpiryNotice",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 120,
  resourceGroupName: "data",
  schedule: { cron: "0 9 * * ? *", timezone: "Asia/Tokyo" },
  environment: {
    NOTICE_FROM_EMAIL: secret("NOTICE_FROM_EMAIL"),
  },
});
