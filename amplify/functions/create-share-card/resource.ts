/*
  Lambda 関数 createShareCard の設定：SNS シェア用の結果カードを作る（M12。ゲスト・ログインユーザー）。
  処理の中身は handler.ts にあります。
  runtime・resourceGroupName の意味は amplify/functions/get-set/resource.ts の説明と同じです。

  - SHARE_TOKEN_SECRET … シェア用のトークンの署名と、カードの ID を決めるための秘密の鍵（_lib/share-token.ts）。
      submitGuestAttempt と同じ値を使う（同じ名前の secret なので、自動で同じ値になる）。
      sandbox は `npx ampx sandbox secret set SHARE_TOKEN_SECRET`、ブランチ（dev・main）は Amplify のコンソールで
      登録します（登録しないとデプロイが失敗する）。値は推測できない長いランダムな文字列にします。
  - 読み書きできるテーブルは amplify/backend.ts で付けます（受験の記録・連続日数・受験日を読み、カードを書く）。
*/
import { defineFunction, secret } from "@aws-amplify/backend";

export const createShareCard = defineFunction({
  name: "createShareCard",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 10,
  resourceGroupName: "data",
  environment: {
    SHARE_TOKEN_SECRET: secret("SHARE_TOKEN_SECRET"),
  },
});
