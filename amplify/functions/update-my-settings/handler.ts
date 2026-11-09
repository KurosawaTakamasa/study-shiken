/*
  ================================================================
  Lambda updateMySettings：本人の設定（受験日）を保存する
  ================================================================
  だれが呼べるか：ログインしている人
  受け取るもの：examDate … 受験日 "YYYY-MM-DD"。null（または省略）なら、受験日を消す
  返すもの：{ examDate } … 保存したあとの受験日（shared/types/mypage.ts の MySettings の形）

  ■ なぜ AppSync で直接書かせず、Lambda で書くのか（セキュリティ）
    UserSettings は「利用者1人に1件」で、id はその人の Cognito の sub です。
    もし本人が AppSync で直接作れる認可ルールにすると、悪意のある人が
    「ほかの人の sub」を id にした設定を先に作ってしまえます。すると、本当の持ち主は
    同じ id の設定を作れなくなります（id はテーブルの中で1つしか作れないため）。
    Lambda で書けば、id を必ず「ログイン情報の sub」にできるので、このおそれがありません。
    そのため、画面からは userId や id を受け取りません（受け取ると、他人を名乗れてしまうため）。

  ■ fontScale（文字の大きさ）について
    UserSettings には fontScale もありますが、M5 で扱うので、ここでは触れません。
    UpdateCommand は「指定した項目だけ」を書き換えるので、fontScale はそのまま残ります。
*/

import { UpdateCommand } from "@aws-sdk/lib-dynamodb";

import { parseExamDate } from "../../../shared/my-stats";
import type { MySettings } from "../../../shared/types/mypage";
import type { Schema } from "../../data/resource";
import { ddb, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";

/**
 * 受験日を保存して、保存した受験日を返す。
 *
 * @param event AppSync から届く情報。event.identity に「呼んだ人」、event.arguments に引数が入っている
 * @returns { examDate } 保存した受験日（消したときは null）
 */
export const handler: Schema["updateMySettings"]["functionHandler"] = async (event) => {
  // 1. だれの設定かは、ログイン情報（sub）だけで決める（画面から届いた値は使わない）
  const sub = requireSub(event.identity);

  /*
    2. 受験日の形を確かめる（shared/my-stats.ts の parseExamDate）。
       画面でも日付の入力欄で選ばせていますが、API は画面を通さずに直接呼ぶこともできるので、
       サーバーでも必ず確かめます（形が違う・存在しない日付・過去・2年より先は、エラーにして断る）。
       null・省略・空文字は「受験日を消す」という意味で、null が返ります。
  */
  const examDate = parseExamDate(event.arguments.examDate, new Date());

  /*
    3. UserSettings を書き換える（なければ作る）。
       UpdateCommand ＝ 項目がなければ新しく作り、あれば指定した項目だけを書き換える DynamoDB の命令。
       UpdateExpression の書き方：
         SET 名前 = 値      … 項目に値を入れる
         REMOVE 名前        … 項目を消す
         if_not_exists(名前, 値) … その項目がまだないときだけ値を入れる（初めて作るときだけ付けたいもの）
       createdAt・__typename は、画面が AppSync 経由で読むときに Amplify が「必ずある」と
       前提にしている項目なので、Lambda で書くときも付けます（_lib/entitlement-db.ts と同じ書き方）。
       __typename のような記号を含む名前は、式の中にそのまま書くと読み違えられるおそれがあるので、
       #typename という仮の名前（ExpressionAttributeNames）で置き換えます。値も :名前 で置き換えて渡します。
  */
  const now = new Date().toISOString();
  const sets = [
    "userId = :sub",
    "updatedAt = :now",
    "createdAt = if_not_exists(createdAt, :now)", // 初めて作るときだけ付ける
    "#typename = if_not_exists(#typename, :typename)",
  ];
  const values: Record<string, unknown> = { ":sub": sub, ":now": now, ":typename": "UserSettings" };
  if (examDate) {
    sets.push("examDate = :examDate");
    values[":examDate"] = examDate;
  }
  // 受験日を消すときは、null を入れるのではなく項目ごと消す（「設定していない」状態に戻すため）
  const remove = examDate ? "" : " REMOVE examDate";

  await ddb.send(
    new UpdateCommand({
      TableName: tableName("TABLE_USER_SETTINGS"),
      Key: { id: sub },
      UpdateExpression: `SET ${sets.join(", ")}${remove}`,
      ExpressionAttributeNames: { "#typename": "__typename" },
      ExpressionAttributeValues: values,
    }),
  );

  // 4. 保存した受験日を返す（画面はこれを使って、カウントダウンの表示を更新する）
  const result: MySettings = { examDate };
  return result;
};
