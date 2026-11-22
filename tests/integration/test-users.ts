/*
  ================================================================
  認可のテスト用の利用者を、sandbox の Cognito に用意する
  ================================================================
  テストでは「ログインした利用者 A」と「別の利用者 B」などを使います（他人のデータを読めないかを確かめるため）。
  2026-11-16 に有料プランをやめたので、以前あった「有料会員にする」関数（setPremium）はなくしました。
  毎回、管理者の操作（AdminCreateUser など）で作り、パスワードもその場で決めた値に設定し直します。
  確認メールは送りません（MessageAction: "SUPPRESS"）。

  ■ 使い捨ての利用者（M6）
    退会のテストは利用者そのものを消すので、上の利用者とは別に、毎回新しい「使い捨て」の利用者を作ります
    （createDisposableUser）。メールアドレスは "kamokub-test-disposable-" で始まり、後片付け
    （deleteDisposableUser）はこの印のある利用者だけを消します。統合テストと E2E の両方で使います。

  ■ テーブル名の読み込み（sandboxTables）
    退会のテストは本人のデータのテーブルを全部見るので、amplify_outputs.json の custom.tables を
    そのまま読む関数（sandboxTables）も、ここに置いています。

  本番の利用者を作ったり書き換えたりしないよう、sandbox のときだけ動きます。
*/

import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import {
  AdminAddUserToGroupCommand,
  AdminCreateUserCommand,
  AdminDeleteUserCommand,
  AdminGetUserCommand,
  AdminSetUserPasswordCommand,
  CognitoIdentityProviderClient,
  ListUsersCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { BatchWriteCommand, DynamoDBDocumentClient, QueryCommand } from "@aws-sdk/lib-dynamodb";

import { readAmplifyOutputs } from "../../scripts/lib/amplify-outputs";

export type TestUser = { email: string; password: string; sub: string };

/** sandbox の接続情報（sandbox でなければエラー） */
export function sandboxOutputs() {
  const outputs = readAmplifyOutputs();
  if (outputs.custom.backendType !== "sandbox") throw new Error("認可のテストは sandbox でだけ実行します");
  return outputs;
}

/** Cognito を管理者として操作する道具と、ユーザープールの ID（sandbox でなければエラー） */
function adminCognito() {
  const outputs = sandboxOutputs();
  return {
    cognito: new CognitoIdentityProviderClient({ region: outputs.auth.aws_region }),
    userPoolId: outputs.auth.user_pool_id,
  };
}

/** 推測されにくいパスワードを作る（大文字・小文字・数字・記号を含める。Cognito のパスワードの決まりに合わせる） */
function newPassword(): string {
  return `Aa1!${randomBytes(12).toString("base64url")}`;
}

/**
 * Cognito に利用者を1人作り、すぐにログインできる状態にする（ensureTestUser と createDisposableUser の共通部分）。
 *
 *   1. AdminCreateUser：管理者として利用者を作る。確認メールは送らない（MessageAction: "SUPPRESS"。
 *      example.com には届かないため）。メールアドレスは確認済み（email_verified）にしておく
 *   2. AdminSetUserPassword：管理者が作った直後は「初回にパスワードの変更が必要」な状態なので、
 *      決まったパスワードに設定し直す（Permanent: true ＝ 変更を求めない）
 *
 * @param email 利用者のメールアドレス
 * @param password 設定するパスワード
 * @returns Cognito のユーザー名と sub
 */
async function createCognitoUser(email: string, password: string): Promise<{ username: string; sub: string }> {
  const { cognito, userPoolId } = adminCognito();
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
  /*
    このユーザープールはメールアドレスでログインする設定（loginWith: email）なので、
    Username にメールアドレスを渡しても、ユーザー名（Username）は sub と同じ値（UUID）になる。
    パスワードの設定などの管理者の操作には、そのユーザー名を使う。
  */
  const username = created.User?.Username;
  const sub = created.User?.Attributes?.find((a) => a.Name === "sub")?.Value;
  if (!username || !sub) throw new Error(`${email} を作れませんでした`);
  await cognito.send(
    new AdminSetUserPasswordCommand({ UserPoolId: userPoolId, Username: username, Password: password, Permanent: true }),
  );
  return { username, sub };
}

/**
 * テスト用の利用者を作る（すでにあればパスワードだけ設定し直す）。
 *
 * @param name 利用者の名前（メールアドレスの一部になる。例："a"）
 */
export async function ensureTestUser(name: string): Promise<TestUser> {
  const { cognito, userPoolId } = adminCognito();
  const email = `kamokub-test-${name}@example.com`;
  const password = newPassword();

  const found = await cognito.send(new ListUsersCommand({ UserPoolId: userPoolId, Filter: `email = "${email}"` }));
  const existing = found.Users?.[0];
  if (!existing?.Username) {
    // まだいなければ新しく作る（パスワードの設定まで createCognitoUser がする）
    const { sub } = await createCognitoUser(email, password);
    return { email, password, sub };
  }
  // すでにいれば、パスワードだけ今回決めた値に設定し直す（前回のパスワードはどこにも残していないため）
  await cognito.send(
    new AdminSetUserPasswordCommand({ UserPoolId: userPoolId, Username: existing.Username, Password: password, Permanent: true }),
  );
  const sub = existing.Attributes?.find((a) => a.Name === "sub")?.Value;
  if (!sub) throw new Error(`${email} の sub が見つかりません`);
  return { email, password, sub };
}

/**
 * テスト用の利用者を、管理者のグループ（admin）に入れる（M10 の管理画面のテスト用）。
 * 入れたあとにログインし直すと、ID トークンの "cognito:groups" に admin が入ります。
 * すでに入っていても、エラーにはなりません。
 *
 * @param email 利用者のメールアドレス（ensureTestUser で作ったもの）
 */
export async function addToAdminGroup(email: string): Promise<void> {
  const { cognito, userPoolId } = adminCognito();
  const found = await cognito.send(new ListUsersCommand({ UserPoolId: userPoolId, Filter: `email = "${email}"` }));
  const username = found.Users?.[0]?.Username;
  if (!username) throw new Error(`${email} が見つかりません`);
  await cognito.send(new AdminAddUserToGroupCommand({ UserPoolId: userPoolId, Username: username, GroupName: "admin" }));
}

/** DynamoDB を直接読み書きする道具（テストで、締め切りや投稿の回数を書き換えるため） */
export function adminDdb() {
  const outputs = sandboxOutputs();
  return {
    ddb: DynamoDBDocumentClient.from(new DynamoDBClient({ region: outputs.auth.aws_region })),
    tables: outputs.custom.tables,
  };
}

// ---------------------------------------------------------------
// 退会のテストで使う「使い捨て」の利用者（M6。統合テストと E2E の両方で使う）
// ---------------------------------------------------------------
/*
  退会のテストは、利用者そのものを消してしまいます。ensureTestUser で作る共有の利用者
  （"a"・"b"・e2e・e2e-a11y など）を退会させると、ほかのテストが動かなくなるので、
  退会のテストでは、毎回ちがうメールアドレスの「使い捨て」の利用者を作ります。
  統合テスト（tests/integration/delete-account.test.ts）と E2E（tests/e2e/account-delete.spec.ts）の
  どちらも、ここの関数を使います。
*/

/** 使い捨ての利用者のメールアドレスの先頭（この印があるものだけを、後片付けで消してよい） */
export const DISPOSABLE_PREFIX = "kamokub-test-disposable-";

/** 使い捨ての利用者。Cognito のユーザー名（username）も持つ（AdminGetUser・AdminDeleteUser で使うため） */
export type DisposableUser = TestUser & { username: string };

/**
 * 使い捨ての利用者を新しく作る（メールアドレスは毎回ちがう）。
 *
 * 名前が DISPOSABLE_PREFIX（kamokub-test-disposable-）で始まるので、
 * 片付けに失敗して残っても、Cognito のコンソールで見分けられます。
 *
 * @param label 何のテストで使うかの目印（メールアドレスの一部になる。例："del"・"e2e-delete"）
 * @returns メールアドレス・パスワード・sub・ユーザー名
 */
export async function createDisposableUser(label: string): Promise<DisposableUser> {
  /*
    メールアドレスに乱数（UUID の先頭8文字）を入れて、毎回ちがう利用者にする。
    同じテストを2回続けて実行しても、前回の利用者（消し忘れたもの）とぶつからないようにするため。
  */
  const email = `${DISPOSABLE_PREFIX}${label}-${randomUUID().slice(0, 8)}@example.com`;
  const password = newPassword();
  const { username, sub } = await createCognitoUser(email, password);
  return { email, password, sub, username };
}

/**
 * Cognito に、その利用者がまだいるかを調べる。
 * 退会したあと、本当に Cognito から消えたかを確かめるために使う。
 *
 * @param username Cognito のユーザー名（DisposableUser の username）
 * @returns いれば true。AdminGetUser が UserNotFoundException（見つからない）なら false
 */
export async function cognitoUserExists(username: string): Promise<boolean> {
  const { cognito, userPoolId } = adminCognito();
  try {
    await cognito.send(new AdminGetUserCommand({ UserPoolId: userPoolId, Username: username }));
    return true;
  } catch (e) {
    if ((e as { name?: string }).name === "UserNotFoundException") return false;
    throw e;
  }
}

/**
 * テストの後片付けで、使い捨ての利用者を消す（もう消えていれば何もしない）。
 * テストが途中で失敗して退会まで進まなかったときにも、利用者が残らないように、afterAll から呼びます。
 *
 * 間違って共有の利用者や本物の利用者を消さないよう、DISPOSABLE_PREFIX で始まるメールアドレスだけを受け付けます。
 */
export async function deleteDisposableUser(user: DisposableUser): Promise<void> {
  if (!user.email.startsWith(DISPOSABLE_PREFIX)) throw new Error(`使い捨ての利用者ではないので消しません：${user.email}`);
  const { cognito, userPoolId } = adminCognito();
  try {
    await cognito.send(new AdminDeleteUserCommand({ UserPoolId: userPoolId, Username: user.username }));
  } catch (e) {
    // UserNotFoundException ＝ もう消えている（退会のテストが成功した）。後片付けとしては成功なので、何もしない
    if ((e as { name?: string }).name !== "UserNotFoundException") throw e;
  }
}

/**
 * amplify_outputs.json の custom.tables を、そのまま（すべてのキーを）読む。
 *
 * readAmplifyOutputs（scripts/lib/amplify-outputs.ts）は、スクリプトが使うテーブル名だけを形のルールで確かめ、
 * それ以外のキー（Attempt・UserSettings・Report など）は取り除いてしまいます。
 * 退会のテストは本人のデータのテーブルを全部見るので、ファイルを直接読みます。
 *
 * @param names 必要なテーブル（モデル名）。1つでもなければ、どれがないかを書いたエラーにする
 * @returns モデル名 → DynamoDB のテーブル名
 */
export function sandboxTables<N extends string>(names: readonly N[]): Record<N, string> {
  sandboxOutputs(); // sandbox でなければここでエラー
  const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), "amplify_outputs.json"), "utf8"));
  const tables = (raw.custom?.tables ?? {}) as Record<string, string>;
  const missing = names.filter((n) => !tables[n]);
  if (missing.length > 0) {
    throw new Error(`amplify_outputs.json の custom.tables に ${missing.join("・")} がありません（amplify/backend.ts の addOutput に足して、sandbox を起動し直してください）`);
  }
  return Object.fromEntries(names.map((n) => [n, tables[n]])) as Record<N, string>;
}

/**
 * テスト用の利用者の、解答の記録（AnswerHistory）をすべて消す（今日のおすすめ問題〈M11〉のテストで、
 * 「記録のない人」「昨日まで○問解いた人」の状態を作り直すため）。
 * 消すのは引数の sub の記録だけ（索引で userId を指定して探す）。sandbox でなければ sandboxTables がエラーにする。
 *
 * @param sub テスト用の利用者の sub
 */
export async function clearAnswerHistory(sub: string): Promise<void> {
  const { ddb } = adminDdb();
  const table = sandboxTables(["AnswerHistory"]).AnswerHistory;
  let startKey: Record<string, unknown> | undefined;
  do {
    const res = await ddb.send(
      new QueryCommand({
        TableName: table,
        IndexName: "answerHistoriesByUserIdAndAnsweredAt",
        KeyConditionExpression: "userId = :s",
        ExpressionAttributeValues: { ":s": sub },
        ProjectionExpression: "id",
        ExclusiveStartKey: startKey,
      }),
    );
    const ids = (res.Items ?? []).map((i) => i.id as string);
    // BatchWrite（まとめて書く・消す命令）は1回に25件まで
    for (let i = 0; i < ids.length; i += 25) {
      await ddb.send(
        new BatchWriteCommand({
          RequestItems: { [table]: ids.slice(i, i + 25).map((id) => ({ DeleteRequest: { Key: { id } } })) },
        }),
      );
    }
    startKey = res.LastEvaluatedKey;
  } while (startKey);
}
