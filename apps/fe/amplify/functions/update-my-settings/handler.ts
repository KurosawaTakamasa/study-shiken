/*
  ================================================================
  Lambda updateMySettings：本人の設定（受験日・文字の大きさ）を保存する
  ================================================================
  だれが呼べるか：ログインしている人
  受け取るもの（どちらも省略できる）：
    examDate  … 受験日 "YYYY-MM-DD"。null（または空文字）なら、受験日を消す
    fontScale … 問題文の文字の大きさ（%。80〜150 の10刻み）。null なら消す（M5）
  返すもの：{ examDate, fontScale } … 保存したあとの設定（shared/types/mypage.ts の MySettings の形）

  ■ 「省略」と「null」を区別する（M5 で fontScale を足したときの決まり）
    受験日はマイページのカウントダウンから、文字の大きさは解答画面のスライダーから、
    別々に保存します。そのため「送らなかった項目」は、今の値のまま残す必要があります。
      - 引数を送らなかった … その項目は変えない
      - null を送った     … その項目を消す
    ただし、AppSync から Lambda に届く event.arguments には、その API に定義されている引数が、
    送らなかったものも null として、すべて入ります（2026-11-10 に sandbox で確認）。
    そのため、1つの API で両方を受け取ると「送らなかった」と「null を送った」を区別できません。
    そこで API を2つに分けました（amplify/data/resource.ts）。どちらもこの Lambda が処理します。
      updateMySettings(examDate) … 受験日だけ。event.arguments には examDate だけが入る
      updateFontScale(fontScale) … 文字の大きさだけ。event.arguments には fontScale だけが入る
    「その名前が arguments にあるか（in 演算子）」で、書き換える項目を決めます。

  ■ なぜ AppSync で直接書かせず、Lambda で書くのか（セキュリティ）
    UserSettings は「利用者1人に1件」で、id はその人の Cognito の sub です。
    もし本人が AppSync で直接作れる認可ルールにすると、悪意のある人が
    「ほかの人の sub」を id にした設定を先に作ってしまえます。すると、本当の持ち主は
    同じ id の設定を作れなくなります（id はテーブルの中で1つしか作れないため）。
    Lambda で書けば、id を必ず「ログイン情報の sub」にできるので、このおそれがありません。
    そのため、画面からは userId や id を受け取りません（受け取ると、他人を名乗れてしまうため）。
*/

import { UpdateCommand } from "@aws-sdk/lib-dynamodb";

import { parseExamDate, parseFontScale } from "../../../shared/my-stats";
import type { MySettings } from "../../../shared/types/mypage";
import type { Schema } from "../../data/resource";
import { ddb, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";

/**
 * 受験日・文字の大きさのうち、送られてきた項目だけを保存して、保存後の設定を返す。
 *
 * @param event AppSync から届く情報。event.identity に「呼んだ人」、event.arguments に引数が入っている
 * @returns { examDate, fontScale } 保存したあとの設定（設定していない項目は null）
 */
/** 2つの API（updateMySettings・updateFontScale）のどちらから呼ばれても受け取れる形 */
type SettingsEvent =
  | Parameters<Schema["updateMySettings"]["functionHandler"]>[0]
  | Parameters<Schema["updateFontScale"]["functionHandler"]>[0];

export const handler = async (event: SettingsEvent) => {
  // 1. だれの設定かは、ログイン情報（sub）だけで決める（画面から届いた値は使わない）
  const sub = requireSub(event.identity);
  const args = event.arguments as { examDate?: string | null; fontScale?: number | null };

  /*
    2. 送られてきた項目の値を確かめる（shared/my-stats.ts の parseExamDate・parseFontScale）。
       画面でも入力欄やスライダーで範囲を決めていますが、API は画面を通さずに直接呼ぶこともできるので、
       サーバーでも必ず確かめます（範囲の外などは、エラーにして断る。このとき何も保存しない）。
       null（受験日は空文字も）は「消す」という意味で、null が返ります。
       両方を先に確かめてから書くので、片方だけが保存されて、もう片方が断られる、ということは起きません。
  */
  // どちらの API から呼ばれたかは、arguments に入っている名前で分かる（ファイル先頭の説明）
  const hasExamDate = "examDate" in args;
  const hasFontScale = "fontScale" in args;
  const examDate = hasExamDate ? parseExamDate(args.examDate, new Date()) : null;
  const fontScale = hasFontScale ? parseFontScale(args.fontScale) : null;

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
  const removes: string[] = [];
  const values: Record<string, unknown> = { ":sub": sub, ":now": now, ":typename": "UserSettings" };

  // 送られてきた項目だけを書き換える。消すときは null を入れるのではなく項目ごと消す（「設定していない」状態に戻すため）
  if (hasExamDate) {
    if (examDate) {
      sets.push("examDate = :examDate");
      values[":examDate"] = examDate;
    } else {
      removes.push("examDate");
    }
  }
  if (hasFontScale) {
    if (fontScale !== null) {
      sets.push("fontScale = :fontScale");
      values[":fontScale"] = fontScale;
    } else {
      removes.push("fontScale");
    }
  }
  const remove = removes.length > 0 ? ` REMOVE ${removes.join(", ")}` : "";

  /*
    ReturnValues: "ALL_NEW" ＝ 書き換えたあとの項目全体を、結果として返してもらう指定。
    片方だけを送ったときも、もう片方の「今の値」を返せるように使います（もう一度読み直す手間が省けます）。
  */
  const res = await ddb.send(
    new UpdateCommand({
      TableName: tableName("TABLE_USER_SETTINGS"),
      Key: { id: sub },
      UpdateExpression: `SET ${sets.join(", ")}${remove}`,
      ExpressionAttributeNames: { "#typename": "__typename" },
      ExpressionAttributeValues: values,
      ReturnValues: "ALL_NEW",
    }),
  );

  // 4. 保存したあとの設定を返す（画面はこれを使って、表示を更新する）
  const saved = res.Attributes ?? {};
  const result: MySettings = {
    examDate: typeof saved.examDate === "string" ? saved.examDate : null,
    fontScale: typeof saved.fontScale === "number" ? saved.fontScale : null,
  };
  return result;
};
