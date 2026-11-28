/*
  Lambda 関数 getStudyDiary の設定：本人の学習日記の1か月分と、その月の日ごとの解いた問題の記録を返す（M15）。
  処理の中身は handler.ts にあります。
  runtime・resourceGroupName の意味は amplify/functions/get-set/resource.ts の説明と同じです。
  読み書きできるテーブルと、その名前（環境変数）は amplify/backend.ts で、必要なものだけ渡します
  （この関数は StudyDiary と AnswerHistory を読むだけ）。
*/
import { defineFunction } from "@aws-amplify/backend";

export const getStudyDiary = defineFunction({
  name: "getStudyDiary",
  entry: "./handler.ts",
  runtime: 24,
  timeoutSeconds: 20,
  resourceGroupName: "data",
});
