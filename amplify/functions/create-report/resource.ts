/*
  Lambda 関数 createReport の設定：問題の誤り報告を受け付け、管理者にメールで知らせる（M10。ログインした人）。
  処理の中身は handler.ts にあります。
  runtime・resourceGroupName の意味は amplify/functions/get-set/resource.ts の説明と同じです。

  environment の secret("…") ＝ 秘密の値（メールアドレスや API の鍵など）を、コードに書かずに Lambda に渡すしくみ。
  値は `npx ampx sandbox secret set <名前>`（Amplify Hosting のブランチはコンソール）で登録し、
  裏側の SSM Parameter Store に暗号化して保存されます（CLAUDE.md の「絶対に守るルール」3）。

  - NOTICE_FROM_EMAIL  … 送信元のメールアドレス。SES で検証済みのもの
  - ADMIN_NOTICE_EMAIL … 通知を受け取る管理者のメールアドレス。個人のアドレスをリポジトリに書かないよう、
                          秘密の値として渡します。sandbox は `npx ampx sandbox secret set ADMIN_NOTICE_EMAIL`、
                          ブランチ（dev・main）は Amplify のコンソールで登録します（登録しないとデプロイが失敗する）。
  - 読み書きできるテーブル、SES の権限は amplify/backend.ts で付けます。
*/
import { defineFunction, secret } from "@aws-amplify/backend";

export const createReport = defineFunction({
  name: "createReport",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 15,
  resourceGroupName: "data",
  environment: {
    NOTICE_FROM_EMAIL: secret("NOTICE_FROM_EMAIL"),
    ADMIN_NOTICE_EMAIL: secret("ADMIN_NOTICE_EMAIL"),
  },
});
