/*
  ================================================================
  Lambda getAifMyStats：AWS AI のマイページの成績を返す（MX-7 後半）
  ================================================================
  だれが呼べるか：ログインユーザー（本人の分だけ。だれの分かは、画面から受け取らずに sub で決める）
  受け取るもの：なし
  返すもの：受験の履歴（新しい順）・分野別の正答率・苦手な分野・回ごとの最高の正答率・連続学習日数

  集計そのものは packages/aif-core/src/my-stats.ts の summarizeMyStats（純粋な関数。単体テストあり）に任せ、
  このファイルは「DB から読む」だけを受け持ちます。
  連続学習日数は、基本情報と同じ UserStats から読みます（試験をまたいで1つ。docs/spec/10-multi-exam.md 9-0）。
*/

import type { QueryCommandOutput } from "@aws-sdk/lib-dynamodb";
import { QueryCommand } from "@aws-sdk/lib-dynamodb";
import { summarizeMyStats, type AttemptRecord } from "@study-shiken/aif-core/my-stats";

import { USER_ID_INDEX } from "../../../shared/account-deletion";
import { jstDate } from "../../../shared/date";
import { displayStreak } from "../../../shared/streak";
import type { Schema } from "../../data/resource";
import { ddb, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";
import { readStreak } from "../_lib/streak";

/*
  AifAttempt の userId＋submittedAt の索引（GSI）の名前。amplify/backend.ts で権限を付けるときと同じ一覧
  （shared/account-deletion.ts の USER_ID_INDEX）から取る。名前を2か所に手で書くと、片方だけ直したときに
  「権限のない索引を検索して失敗する」おそれがあるため
*/
const AIF_ATTEMPT_BY_USER_INDEX = USER_ID_INDEX.AifAttempt;

export const handler: Schema["getAifMyStats"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);
  const [attempts, streakState] = await Promise.all([listAttempts(sub), readStreak(sub)]);
  return {
    ...summarizeMyStats(attempts),
    streak: displayStreak(streakState, jstDate(new Date())),
  };
};

/**
 * 本人の受験をすべて読む。
 * Query は1回で読める量に上限（1MB）があるので、続き（LastEvaluatedKey）がなくなるまでくり返します（ページ送り）。
 *
 * @param sub 本人の sub
 * @returns 受験の記録（新しい順）
 */
async function listAttempts(sub: string): Promise<AttemptRecord[]> {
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
          #名前 と書いて ExpressionAttributeNames で本当の項目名に置き換える（基本情報の getMyStats と同じ）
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
