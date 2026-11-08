/*
  ================================================================
  sandbox 専用：利用者の権利（Entitlement）を手で書き換える（npm run dev:entitlement）
  ================================================================
  決済（M4）を作る前に、「有料会員なら有料セットを解ける」「無料会員なら断られる」ことを
  確かめるためのスクリプトです。本番の利用者の権利を誤って書き換えないよう、
  amplify_outputs.json の backendType が "sandbox" のときだけ動きます。

  使い方：
    npm run dev:entitlement -- --email you@example.com --pass-days 90   … 3か月パックを持っていることにする
    npm run dev:entitlement -- --email you@example.com --past-due       … 月額プランの支払いに失敗している状態
    npm run dev:entitlement -- --email you@example.com --clear          … 権利をなくす（無料会員に戻す）

  メールアドレスから利用者の sub（ID）を、Cognito のユーザープールで探します。
*/

import { CognitoIdentityProviderClient, ListUsersCommand } from "@aws-sdk/client-cognito-identity-provider";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DeleteCommand, DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

import { readAmplifyOutputs } from "./lib/amplify-outputs";

/** メールアドレスから、利用者の sub を探す */
async function findSub(region: string, userPoolId: string, email: string): Promise<string> {
  // メールアドレスに " が入っていると検索条件が壊れるので、断る
  if (!/^[^\s"@]+@[^\s"@]+$/.test(email)) throw new Error("メールアドレスの形が正しくありません");
  const cognito = new CognitoIdentityProviderClient({ region });
  const res = await cognito.send(
    new ListUsersCommand({ UserPoolId: userPoolId, Filter: `email = "${email}"`, Limit: 1 }),
  );
  const sub = res.Users?.[0]?.Attributes?.find((a) => a.Name === "sub")?.Value;
  if (!sub) throw new Error(`${email} の利用者が見つかりません（先に画面で登録してください）`);
  return sub;
}

async function main() {
  const argv = process.argv.slice(2);
  const get = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };

  const outputs = readAmplifyOutputs();
  if (outputs.custom.backendType !== "sandbox") {
    throw new Error(`このスクリプトは sandbox 専用です（今の接続先：${outputs.custom.backendType}）`);
  }

  const email = get("--email");
  if (!email) throw new Error("--email を指定してください");
  const region = outputs.auth.aws_region;
  const sub = await findSub(region, outputs.auth.user_pool_id, email);
  const table = outputs.custom.tables.Entitlement;
  const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));

  if (argv.includes("--clear")) {
    await ddb.send(new DeleteCommand({ TableName: table, Key: { id: sub } }));
    console.log(`${email} の権利をなくしました（無料会員）。`);
    return;
  }

  const now = new Date();
  const item: Record<string, unknown> = {
    id: sub,
    userId: sub,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    __typename: "Entitlement",
  };
  if (argv.includes("--past-due")) {
    item.subscriptionStatus = "past_due";
    item.currentPeriodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  } else {
    const days = Number(get("--pass-days") ?? "90");
    if (!Number.isFinite(days)) throw new Error("--pass-days は日数（数）で指定してください");
    item.passExpiresAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
  }
  await ddb.send(new PutCommand({ TableName: table, Item: item }));
  console.log(`${email} の権利を書き換えました：`, item);
}

main().catch((e: unknown) => {
  console.error((e as Error).message);
  process.exit(1);
});
