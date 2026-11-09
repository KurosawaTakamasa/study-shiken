/*
  ================================================================
  権利（Entitlement）の DB の読み書き（課金の Lambda で共通）
  ================================================================
  Entitlement は「利用者1人に1件」で、id は Cognito の sub です（02-data-model.md 2-1）。
  書けるのは課金の Lambda（createCheckoutSession・stripeWebhook）と、退会の Lambda（M6）だけです。

  ■ 「なければ作り、あれば一部だけ書き換える」書き方（UpdateCommand）
    DynamoDB の UpdateCommand は、項目がなければ新しく作り、あれば指定した項目だけを書き換えます。
    Entitlement は、最初の申し込みのときにはまだないことがあるので、この書き方を使います。
    画面（AppSync）が読むときに必要な createdAt・__typename なども、なければ付けます（if_not_exists）。
*/

import { GetCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

import { ddb, tableName } from "./db";

/** DB の Entitlement の項目（課金に関係するもの） */
export type EntitlementItem = {
  id: string;
  userId: string;
  stripeCustomerId?: string | null;
  subscriptionId?: string | null;
  subscriptionStatus?: string | null;
  currentPeriodEnd?: string | null;
  cancelAtPeriodEnd?: boolean | null;
  passExpiresAt?: string | null;
};

/** Entitlement の「stripeCustomerId」の索引（GSI）の名前（Amplify が data/resource.ts から付けたもの） */
export const ENTITLEMENT_BY_CUSTOMER_INDEX = "entitlementsByStripeCustomerId";

/** 本人の Entitlement を読む。なければ null */
export async function readEntitlement(sub: string): Promise<EntitlementItem | null> {
  const res = await ddb.send(new GetCommand({ TableName: tableName("TABLE_ENTITLEMENT"), Key: { id: sub } }));
  return (res.Item as EntitlementItem | undefined) ?? null;
}

/**
 * Stripe の Customer ID から、Entitlement を探す（Webhook で、通知がだれのものかを知るため）。
 *
 * @returns 見つかった Entitlement。なければ null
 */
export async function findEntitlementByCustomer(customerId: string): Promise<EntitlementItem | null> {
  const res = await ddb.send(
    new QueryCommand({
      TableName: tableName("TABLE_ENTITLEMENT"),
      IndexName: ENTITLEMENT_BY_CUSTOMER_INDEX,
      KeyConditionExpression: "stripeCustomerId = :c",
      ExpressionAttributeValues: { ":c": customerId },
    }),
  );
  return (res.Items?.[0] as EntitlementItem | undefined) ?? null;
}

/**
 * Entitlement の項目を書き換える（なければ作る）。
 *
 * @param sub 本人の sub（＝ Entitlement の id）
 * @param fields 書き換える項目（null は「空にする」）
 * @param condition 条件つきで書くときの条件（省略できる）。名前は #名前、値は :名前 で書き、names・values で渡す
 */
export async function updateEntitlement(
  sub: string,
  fields: Record<string, string | boolean | null>,
  condition?: { expression: string; names?: Record<string, string>; values?: Record<string, unknown> },
): Promise<void> {
  const now = new Date().toISOString();
  const names: Record<string, string> = { ...(condition?.names ?? {}) };
  const values: Record<string, unknown> = {
    ":sub": sub,
    ":now": now,
    ":typename": "Entitlement",
    ...(condition?.values ?? {}),
  };
  const sets = [
    "userId = :sub",
    "updatedAt = :now",
    "createdAt = if_not_exists(createdAt, :now)", // 初めて作るときだけ付ける
    "#typename = if_not_exists(#typename, :typename)",
  ];
  names["#typename"] = "__typename";
  Object.entries(fields).forEach(([key, value], i) => {
    names[`#f${i}`] = key;
    values[`:f${i}`] = value;
    sets.push(`#f${i} = :f${i}`);
  });

  await ddb.send(
    new UpdateCommand({
      TableName: tableName("TABLE_ENTITLEMENT"),
      Key: { id: sub },
      UpdateExpression: `SET ${sets.join(", ")}`,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ...(condition ? { ConditionExpression: condition.expression } : {}),
    }),
  );
}
