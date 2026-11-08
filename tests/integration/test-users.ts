/*
  ================================================================
  認可のテスト用の利用者を、sandbox の Cognito に用意する
  ================================================================
  テストでは「無料会員 A」「有料会員 P」「別の利用者 B」の3人を使います。
  毎回、管理者の操作（AdminCreateUser など）で作り、パスワードもその場で決めた値に設定し直します。
  確認メールは送りません（MessageAction: "SUPPRESS"）。

  本番の利用者を作ったり書き換えたりしないよう、sandbox のときだけ動きます。
*/

import { randomBytes } from "node:crypto";

import {
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
  CognitoIdentityProviderClient,
  ListUsersCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DeleteCommand, DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

import { readAmplifyOutputs } from "../../scripts/lib/amplify-outputs";

export type TestUser = { email: string; password: string; sub: string };

/** sandbox の接続情報（sandbox でなければエラー） */
export function sandboxOutputs() {
  const outputs = readAmplifyOutputs();
  if (outputs.custom.backendType !== "sandbox") throw new Error("認可のテストは sandbox でだけ実行します");
  return outputs;
}

/**
 * テスト用の利用者を作る（すでにあればパスワードだけ設定し直す）。
 *
 * @param name 利用者の名前（メールアドレスの一部になる。例："a"）
 */
export async function ensureTestUser(name: string): Promise<TestUser> {
  const outputs = sandboxOutputs();
  const region = outputs.auth.aws_region;
  const userPoolId = outputs.auth.user_pool_id;
  const cognito = new CognitoIdentityProviderClient({ region });
  const email = `kamokub-test-${name}@example.com`;
  // 推測されにくいパスワード（大文字・小文字・数字・記号を含める。Cognito のパスワードの決まりに合わせる）
  const password = `Aa1!${randomBytes(12).toString("base64url")}`;

  const found = await cognito.send(new ListUsersCommand({ UserPoolId: userPoolId, Filter: `email = "${email}"` }));
  let username = found.Users?.[0]?.Username;
  if (!username) {
    const created = await cognito.send(
      new AdminCreateUserCommand({
        UserPoolId: userPoolId,
        Username: email,
        MessageAction: "SUPPRESS",
        UserAttributes: [
          { Name: "email", Value: email },
          { Name: "email_verified", Value: "true" },
        ],
      }),
    );
    username = created.User?.Username;
  }
  await cognito.send(
    new AdminSetUserPasswordCommand({ UserPoolId: userPoolId, Username: username, Password: password, Permanent: true }),
  );
  const again = await cognito.send(new ListUsersCommand({ UserPoolId: userPoolId, Filter: `email = "${email}"` }));
  const sub = again.Users?.[0]?.Attributes?.find((a) => a.Name === "sub")?.Value;
  if (!sub) throw new Error(`${email} の sub が見つかりません`);
  return { email, password, sub };
}

/** DynamoDB を直接読み書きする道具（テストで、権利や締め切りを書き換えるため） */
export function adminDdb() {
  const outputs = sandboxOutputs();
  return {
    ddb: DynamoDBDocumentClient.from(new DynamoDBClient({ region: outputs.auth.aws_region })),
    tables: outputs.custom.tables,
  };
}

/**
 * 利用者の権利を設定する。
 *
 * @param sub 利用者の sub
 * @param premium true なら3か月パックを持っている状態、false なら権利なし
 */
export async function setPremium(sub: string, premium: boolean): Promise<void> {
  const { ddb, tables } = adminDdb();
  if (!premium) {
    await ddb.send(new DeleteCommand({ TableName: tables.Entitlement, Key: { id: sub } }));
    return;
  }
  const now = new Date();
  await ddb.send(
    new PutCommand({
      TableName: tables.Entitlement,
      Item: {
        id: sub,
        userId: sub,
        passExpiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        __typename: "Entitlement",
      },
    }),
  );
}
