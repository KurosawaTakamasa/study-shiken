/*
  Lambda 関数 saveStudyDiary の設定：本人のその日の学習日記を保存する（全部空なら消す。M15）。
  処理の中身は handler.ts にあります。
  runtime・resourceGroupName の意味は amplify/functions/get-set/resource.ts の説明と同じです。
  読み書きできるテーブルと、その名前（環境変数）は amplify/backend.ts で、必要なものだけ渡します
  （この関数が読み書きできるのは StudyDiary だけ）。
*/
import { defineFunction } from "@aws-amplify/backend";

export const saveStudyDiary = defineFunction({
  name: "saveStudyDiary",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 20,
  resourceGroupName: "data",
});
