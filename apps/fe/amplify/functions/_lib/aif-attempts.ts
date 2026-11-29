/*
  ================================================================
  AWS AI プラクティショナーの受験の記録（AifAttempt）を読む（2026-11-29）
  ================================================================
  AWS AI のマイページ（getAifMyStats）と、入口のマイページ（getPortalOverview）の両方で使います。
  もとは aif-get-my-stats/handler.ts の中にあった関数を、2つの Lambda で同じものを使うためにここへ移しました。

  ■ _lib/aif.ts に入れない理由
    _lib/aif.ts は、問題・正解・解説の入った aif-pool.json（約1.6MB）を読み込みます。
    Lambda を組み立てるとき（esbuild）は、読み込んだファイルの中身がすべてプログラムに入るので、
    受験の記録を読むだけの getAifMyStats まで大きくなり、起動（コールドスタート ＝ しばらく使われていなかった
    Lambda を最初に動かすときの準備）が遅くなります。そこで、問題を使わないこの関数は別のファイルにしています。
*/

import { QueryCommand, type QueryCommandOutput } from "@aws-sdk/lib-dynamodb";
import type { AttemptRecord } from "@study-shiken/aif-core/my-stats";

import { USER_ID_INDEX } from "../../../shared/account-deletion";
import { ddb, tableName } from "./db";

/*
  AifAttempt の userId＋submittedAt の索引（GSI）の名前。amplify/backend.ts で権限を付けるときと同じ一覧
  （shared/account-deletion.ts の USER_ID_INDEX）から取る。名前を2か所に手で書くと、片方だけ直したときに
  「権限のない索引を検索して失敗する」おそれがあるため
*/
const AIF_ATTEMPT_BY_USER_INDEX = USER_ID_INDEX.AifAttempt;

/**
 * 本人の AWS AI の受験をすべて、新しい順に読む。
 * Query は1回で読める量に上限（1MB）があるので、続き（LastEvaluatedKey）がなくなるまでくり返します（ページ送り）。
 *
 * @param sub 本人の sub（event.identity から取り出したもの。画面から届いた値は使わない）
 * @returns 受験の記録（新しい順）
 */
export async function listOwnAifAttempts(sub: string): Promise<AttemptRecord[]> {
  const items: AttemptRecord[] = [];
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const res: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: tableName("TABLE_AIF_ATTEMPT"),
        IndexName: AIF_ATTEMPT_BY_USER_INDEX,
        KeyConditionExpression: "userId = :sub",
        ExpressionAttributeValues: { ":sub": sub },
        ScanIndexForward: false, // 並べ替えのキー（submittedAt）の大きい順＝新しい順
        /*
          必要な項目だけを取り出す。mode・total などは DynamoDB の「予約語」に当たるので、
          #名前 と書いて ExpressionAttributeNames で本当の項目名に置き換える（基本情報の listOwnAttempts と同じ）
        */
        ProjectionExpression: "#id, #setId, #mode, #correctCount, #total, #rate, #durationSec, #byDomain, #submittedAt",
        ExpressionAttributeNames: {
          "#id": "id",
          "#setId": "setId",
          "#mode": "mode",
          "#correctCount": "correctCount",
          "#total": "total",
          "#rate": "rate",
          "#durationSec": "durationSec",
          "#byDomain": "byDomain",
          "#submittedAt": "submittedAt",
        },
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) items.push(item as AttemptRecord);
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return items;
}
