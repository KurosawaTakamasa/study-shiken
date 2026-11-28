/*
  Lambda 関数 snsDailyPost の設定：X に「今日の1問」を自動で投稿する（毎日 7:30、Asia/Tokyo。M1.5）。
  処理の中身は handler.ts にあります。

  - schedule … 決まった時刻に自動で動かす設定。Amplify が EventBridge Scheduler（AWS の「決まった時刻に動かす」
    しくみ）を作ります。cron の書き方は「分 時 日 月 曜日 年」で、"30 7 * * ? *" は「毎日 7時30分」。
    通勤・通学の時間に合わせています。timezone を Asia/Tokyo にしているので、日本の時刻で動きます
    （指定しないと UTC の時刻＝日本の9時間前になる）。
  - X_API_KEY・X_API_SECRET・X_ACCESS_TOKEN・X_ACCESS_TOKEN_SECRET … X の API の4つの鍵。
    コードに書かず、秘密の値として渡します。sandbox は `npx ampx sandbox secret set X_API_KEY` など、
    ブラウザで動く環境（dev・main）は Amplify のコンソールで登録します（登録しないと、デプロイが失敗する）。
  - NOTICE_FROM_EMAIL・ADMIN_NOTICE_EMAIL … 投稿できなかったときに、開発者にメールで知らせるための送信元と宛先
    （誤り報告の通知〈create-report〉と同じもの。秘密の値の渡し方の説明も create-report/resource.ts にあります）。
  - timeoutSeconds: 60 … 画像を取ってきて X に送るので、ふつうの関数より長めにしている。
  - resourceGroupName: "data" … 投稿の記録（SnsPostLog のテーブル）を直接読み書きするので、データと同じまとまりに入れる。
  - テーブルと SES の権限、投稿してよい環境かどうか（SNS_POST_ENABLED）は amplify/backend.ts で決めます。
*/
import { defineFunction, secret } from "@aws-amplify/backend";

export const snsDailyPost = defineFunction({
  name: "snsDailyPost",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 60,
  resourceGroupName: "data",
  schedule: { cron: "30 7 * * ? *", timezone: "Asia/Tokyo" },
  environment: {
    X_API_KEY: secret("X_API_KEY"),
    X_API_SECRET: secret("X_API_SECRET"),
    X_ACCESS_TOKEN: secret("X_ACCESS_TOKEN"),
    X_ACCESS_TOKEN_SECRET: secret("X_ACCESS_TOKEN_SECRET"),
    NOTICE_FROM_EMAIL: secret("NOTICE_FROM_EMAIL"),
    ADMIN_NOTICE_EMAIL: secret("ADMIN_NOTICE_EMAIL"),
  },
});
