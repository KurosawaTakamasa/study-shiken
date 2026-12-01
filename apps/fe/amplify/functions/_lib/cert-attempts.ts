/*
  ================================================================
  AWS 認定（CLF・SAA）の受験の記録（CertAttempt）を読む（AWS-7。2026-12-02）
  ================================================================
  AWS 認定のマイページ（getCertMyStats）と、入口のマイページ（getPortalOverview）の両方で使います。
  AWS AI の _lib/aif-attempts.ts と同じ役割です。

  ■ _lib/cert.ts に入れない理由
    _lib/cert.ts は、問題・正解・解説の入った clf-pool.json・saa-pool.json（合わせて約2.5MB）を読み込みます。
    Lambda を組み立てるとき（esbuild）は、読み込んだファイルの中身がすべてプログラムに入るので、
    受験の記録を読むだけの関数まで大きくなり、起動（コールドスタート）が遅くなります。そこで別のファイルにしています。
*/

import { QueryCommand, type QueryCommandOutput } from "@aws-sdk/lib-dynamodb";
import type { ExamId } from "@study-shiken/cert-core/exam-spec";
import type { AttemptRecord } from "@study-shiken/cert-core/my-stats";

import { USER_ID_INDEX } from "../../../shared/account-deletion";
import { ddb, tableName } from "./db";

/**
 * 本人の、その試験の受験をすべて、新しい順に読む。
 * CertAttempt の userId＋submittedAt の索引（GSI）で本人の行を探し、FilterExpression でその試験の行だけにします。
 * Query は1回で読める量に上限（1MB）があるので、続き（LastEvaluatedKey）がなくなるまでくり返します（ページ送り）。
 *
 * @param sub 本人の sub（event.identity から取り出したもの。画面から届いた値は使わない）
 * @param exam 試験の ID
 * @returns 受験の記録（新しい順）
 */
export async function listOwnCertAttempts(sub: string, exam: ExamId): Promise<AttemptRecord[]> {
  const items: AttemptRecord[] = [];
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const res: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: tableName("TABLE_CERT_ATTEMPT"),
        IndexName: USER_ID_INDEX.CertAttempt,
        KeyConditionExpression: "userId = :sub",
        FilterExpression: "#exam = :exam",
        ExpressionAttributeValues: { ":sub": sub, ":exam": exam },
        ScanIndexForward: false, // 並べ替えのキー（submittedAt）の大きい順＝新しい順
        /*
          必要な項目だけを取り出す。mode・total などは DynamoDB の「予約語」に当たるので、
          #名前 と書いて ExpressionAttributeNames で本当の項目名に置き換える（AWS AI の listOwnAifAttempts と同じ）
        */
        ProjectionExpression: "#id, #exam, #setId, #mode, #correctCount, #total, #rate, #durationSec, #byDomain, #submittedAt",
        ExpressionAttributeNames: {
          "#id": "id",
          "#exam": "exam",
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
