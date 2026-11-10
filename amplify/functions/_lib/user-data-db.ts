/*
  ================================================================
  本人のデータを、まとめて探して消す DB の処理（退会の Lambda で使う）
  ================================================================
  退会（Lambda deleteAccount）では、本人の受験の記録などを「userId の索引（GSI）」で探して消します。
  索引の名前の一覧（USER_ID_INDEX）は shared/account-deletion.ts にあります
  （amplify/backend.ts の権限と同じ一覧を使うため。説明もそちらにあります）。

  ■ BatchWrite（まとめて書く・消す命令）の決まり
    - 1回に25件まで
    - 混んでいるときなどは、一部が処理されずに UnprocessedItems（処理できなかった分）として返ってくる。
      これはエラーではないので、自分で残りを送り直す必要がある（送り直さないと、消し残りが出る）
*/

import {
  BatchWriteCommand,
  QueryCommand,
  type BatchWriteCommandOutput,
  type QueryCommandOutput,
} from "@aws-sdk/lib-dynamodb";

import { chunk, USER_ID_INDEX, type UserIdIndexModel } from "../../../shared/account-deletion";
import { ddb } from "./db";

/**
 * BatchWrite に渡す「1つのテーブルへの命令の一覧」の型（ここでは { DeleteRequest: { Key: { id } } } の配列）。
 * SDK の型から取り出しています。
 *   BatchWriteCommandOutput["UnprocessedItems"] … 処理できなかった分（テーブル名 → 命令の一覧）。ないこともある
 *   NonNullable<…>                              … 「ないこと（undefined）」を除いた型にする
 *   [string]                                    … テーブル名で引いた中身＝命令の一覧
 * 送る命令と、送り返されてくる「処理できなかった分」が同じ型なので、そのまま送り直せます。
 */
type DeleteRequests = NonNullable<BatchWriteCommandOutput["UnprocessedItems"]>[string];

/** BatchWrite で、処理できなかった分を送り直す回数の上限 */
const MAX_RETRIES = 8;

/**
 * やり直す前に少し待つ（待つ時間を少しずつ長くする）。
 * 混んでいて処理されなかったのに、すぐ送り直すと、また処理されないことが多いため。
 *
 * @param attempt 何回目の送り直しか（1から）
 */
function backoff(attempt: number): Promise<void> {
  const ms = 50 * 2 ** attempt + Math.random() * 50;
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * userId の索引で、その人の項目の id をすべて探す。
 * Query（索引の「この値」に当てはまる項目を読む命令）は1回に読める量に上限があるので、
 * 続き（LastEvaluatedKey）がなくなるまでくり返します。
 * 消すのに必要なのは id だけなので、ProjectionExpression で id だけを読みます。
 *
 * @param table テーブル名
 * @param model モデルの名前（USER_ID_INDEX から索引の名前を引く）
 * @param sub 本人の sub（event.identity から取り出したもの）
 * @returns 見つかった項目の id の一覧
 */
export async function listIdsByUser(table: string, model: UserIdIndexModel, sub: string): Promise<string[]> {
  const ids: string[] = [];
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const res: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: table,
        IndexName: USER_ID_INDEX[model],
        KeyConditionExpression: "userId = :sub",
        ExpressionAttributeValues: { ":sub": sub },
        ProjectionExpression: "id",
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) ids.push(item.id as string);
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return ids;
}

/**
 * id の一覧の項目を、25件ずつ BatchWrite で消す。処理されなかった分（UnprocessedItems）は送り直す。
 * もともとない id を消そうとしてもエラーにはならないので、2回目に呼んでも問題ありません（冪等）。
 *
 * @param table テーブル名
 * @param ids 消す項目の id
 * @returns 消した件数（送った id の数）
 * @throws 送り直しても処理されない分が残ったとき（何件残ったかをメッセージに入れる）
 */
export async function deleteByIds(table: string, ids: readonly string[]): Promise<number> {
  for (const part of chunk(ids, 25)) {
    let requests: DeleteRequests = part.map((id) => ({ DeleteRequest: { Key: { id } } }));
    // 送る → 残りがなければ終わり → 回数を超えたらエラー → 待つ → （残りだけを）送る … のくり返し
    for (let retries = 0; ; retries++) {
      const res: BatchWriteCommandOutput = await ddb.send(new BatchWriteCommand({ RequestItems: { [table]: requests } }));
      requests = res.UnprocessedItems?.[table] ?? [];
      if (requests.length === 0) break;
      if (retries >= MAX_RETRIES) {
        throw new Error(`${table} の ${requests.length} 件を、送り直しても消せませんでした`);
      }
      await backoff(retries + 1);
    }
  }
  return ids.length;
}

/**
 * 索引で本人の項目を探して、すべて消す（listIdsByUser ＋ deleteByIds）。
 *
 * @param table テーブル名
 * @param model モデルの名前（USER_ID_INDEX のキー）
 * @param sub 本人の sub
 * @returns 消した件数
 */
export async function deleteAllByUser(table: string, model: UserIdIndexModel, sub: string): Promise<number> {
  const ids = await listIdsByUser(table, model, sub);
  return deleteByIds(table, ids);
}
