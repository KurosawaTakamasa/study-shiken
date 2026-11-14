/*
  ================================================================
  Lambda rateQuestion：問題の評価（星1〜5）を保存する（M10。有料会員のみ）
  ================================================================
  docs/spec/03-features.md 5章。
  だれが呼べるか：有料会員
  受け取るもの：問題ID、星の数（1〜5）
  返すもの：{ questionId, score }

  ■ 1人1問1件（2回目は上書き）
    評価の id を「<sub>#<問題ID>」にしているので（shared/feedback.ts の ratingId）、
    同じ人が同じ問題をもう一度評価すると、同じ id に書くことになり、前の評価が上書きされます。
    件数が増えないので、誤り報告のような連続投稿の制限はかけていません（M10 の計画で開発者の了承済み）。

  ■ createdAt を上書きしない
    UpdateCommand（項目の一部だけを書く命令）で、createdAt は if_not_exists（まだなければ書く）にしています。
    最初に評価した日時を残しておくためです。
*/

import { UpdateCommand } from "@aws-sdk/lib-dynamodb";

import { ratingId, validateScore } from "../../../shared/feedback";
import type { Schema } from "../../data/resource";
import { ddb, questionExists, tableName } from "../_lib/db";
import { requirePremium } from "../_lib/premium";

export const handler: Schema["rateQuestion"]["functionHandler"] = async (event) => {
  // だれの評価かは、引数ではなくログイン情報の sub で決める（他人の評価を書き換えられないように）
  const sub = await requirePremium(event.identity);
  const { questionId } = event.arguments;
  const score = validateScore(event.arguments.score);
  if (!(await questionExists(questionId))) throw new Error("問題が見つかりません");

  const now = new Date().toISOString();
  await ddb.send(
    new UpdateCommand({
      TableName: tableName("TABLE_RATING"),
      Key: { id: ratingId(sub, questionId) },
      UpdateExpression:
        "SET userId = :sub, questionId = :q, score = :score, updatedAt = :now, " +
        "createdAt = if_not_exists(createdAt, :now), #t = :typename",
      ExpressionAttributeNames: { "#t": "__typename" },
      ExpressionAttributeValues: { ":sub": sub, ":q": questionId, ":score": score, ":now": now, ":typename": "Rating" },
    }),
  );

  return { questionId, score };
};
