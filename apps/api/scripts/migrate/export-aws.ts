/*
  ================================================================
  今の AWS の記録を、読むだけで書き出す（Cloudflare 移行の CF-9・CF-10。計画書の6章の1）
  ================================================================
  DynamoDB の表（記録の16の表）を Scan で、Cognito の利用者の一覧を ListUsers で読み、
  1つの表ごとに1つの JSON ファイルにして、指定したフォルダに書き出します。
  AWS には**読む操作しか送りません**（Scan・ListUsers・ListUsersInGroup・ListTables）。

  ■ 使い方（AWS には、先に `aws login` でログインしておく）
    npx tsx scripts/migrate/export-aws.ts --list                       … 表の名前の組（API の ID ごと）を表示するだけ
    npx tsx scripts/migrate/export-aws.ts --api-id <ID> --user-pool-id <ID> --out <フォルダ>

  ■ 個人の情報の扱い（大事）
    書き出したファイルには、メールアドレスや学習の記録が入ります。
    - 書き出し先は、このリポジトリの外（Git に入らない場所）でなければ断ります
    - 使い終わったら、フォルダごと消します（計画書の6章）
    - 画面（ログ）には、件数だけを出し、メールアドレスなどの中身は出しません

  ■ 表の名前
    Amplify は表を "<モデルの名前>-<API の ID>-NONE" という名前で作ります。本番（main）と dev では API の ID が違うので、
    --list で確かめてから、本番の ID を --api-id に渡します。
*/

import { mkdirSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";

import {
  CognitoIdentityProviderClient,
  ListUsersCommand,
  ListUsersInGroupCommand,
  type UserType,
} from "@aws-sdk/client-cognito-identity-provider";
import { DynamoDBClient, ListTablesCommand } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";

import { TABLE_NAMES, type CognitoUser, type DynamoItem } from "./lib/transform";

const REPO_ROOT = resolve(import.meta.dirname, "../../../..");

const { values } = parseArgs({
  options: {
    list: { type: "boolean", default: false },
    "api-id": { type: "string" },
    "user-pool-id": { type: "string" },
    out: { type: "string" },
    region: { type: "string", default: "ap-northeast-1" },
  },
});

const region = values.region;
const dynamo = new DynamoDBClient({ region });
// DocumentClient ＝ DynamoDB の型つきの値（{ S: "…" } など）を、ふつうの JavaScript の値に直してくれる部品
const doc = DynamoDBDocumentClient.from(dynamo);

/** すべての表の名前を読む（ページを最後までたどる） */
async function listAllTables(): Promise<string[]> {
  const names: string[] = [];
  let start: string | undefined;
  do {
    const r = await dynamo.send(new ListTablesCommand({ ExclusiveStartTableName: start }));
    names.push(...(r.TableNames ?? []));
    start = r.LastEvaluatedTableName;
  } while (start);
  return names;
}

/** 1つの表を、最後まで Scan で読む（Scan は1回に 1MB までなので、続きの印 LastEvaluatedKey をたどる） */
async function scanAll(tableName: string): Promise<DynamoItem[]> {
  const items: DynamoItem[] = [];
  let start: Record<string, unknown> | undefined;
  do {
    // ConsistentRead：書いた直後の項目も漏らさず読む（切り替えの日の差分の取り直しのため）
    const r = await doc.send(new ScanCommand({ TableName: tableName, ExclusiveStartKey: start, ConsistentRead: true }));
    items.push(...((r.Items ?? []) as DynamoItem[]));
    start = r.LastEvaluatedKey;
  } while (start);
  return items;
}

/** Cognito の利用者の属性を1つ読む */
function attr(user: UserType, name: string): string | undefined {
  return user.Attributes?.find((a) => a.Name === name)?.Value;
}

/** Cognito の利用者を全員読む。admin のグループの人には isAdmin を付ける */
async function listCognitoUsers(userPoolId: string): Promise<CognitoUser[]> {
  const cognito = new CognitoIdentityProviderClient({ region });
  const admins = new Set<string>();
  let next: string | undefined;
  do {
    const r = await cognito.send(new ListUsersInGroupCommand({ UserPoolId: userPoolId, GroupName: "admin", NextToken: next }));
    for (const u of r.Users ?? []) {
      const sub = attr(u, "sub");
      if (sub) admins.add(sub);
    }
    next = r.NextToken;
  } while (next);

  const users: CognitoUser[] = [];
  let token: string | undefined;
  do {
    const r = await cognito.send(new ListUsersCommand({ UserPoolId: userPoolId, PaginationToken: token }));
    for (const u of r.Users ?? []) {
      const sub = attr(u, "sub");
      if (!sub) continue;
      users.push({
        sub,
        email: attr(u, "email") ?? "",
        emailVerified: attr(u, "email_verified") === "true",
        status: u.UserStatus ?? "",
        enabled: u.Enabled !== false,
        isAdmin: admins.has(sub),
        createdAt: (u.UserCreateDate ?? new Date()).toISOString(),
        updatedAt: (u.UserLastModifiedDate ?? u.UserCreateDate ?? new Date()).toISOString(),
      });
    }
    token = r.PaginationToken;
  } while (token);
  return users;
}

async function main(): Promise<void> {
  const tables = await listAllTables();

  if (values.list) {
    // API の ID ごとに、記録の表がいくつそろっているかを出す
    const groups = new Map<string, string[]>();
    for (const t of tables) {
      const m = /^([A-Za-z]+)-([a-z0-9]+)-NONE$/.exec(t);
      if (!m || !TABLE_NAMES.includes(m[1] as never)) continue;
      groups.set(m[2], [...(groups.get(m[2]) ?? []), m[1]]);
    }
    for (const [apiId, models] of groups) console.log(`${apiId}：記録の表 ${models.length} / ${TABLE_NAMES.length}`);
    return;
  }

  const apiId = values["api-id"];
  const poolId = values["user-pool-id"];
  if (!apiId || !poolId || !values.out) throw new Error("--api-id・--user-pool-id・--out が要ります（--list で表の組を確かめられます）");
  const out = resolve(values.out);
  // 個人の情報を、うっかりリポジトリの中（Git や Dropbox で共有される場所）に書かないように断る
  if (!relative(REPO_ROOT, out).startsWith("..")) throw new Error("書き出し先は、リポジトリの外のフォルダにしてください");
  mkdirSync(out, { recursive: true });

  const counts: Record<string, number> = {};
  for (const model of TABLE_NAMES) {
    const tableName = `${model}-${apiId}-NONE`;
    /*
      CLF・SAA の表（Cert*）は、AWS には作っていない（Cloudflare に移すときに足した）。
      ない表は「0件」として書き出す。それ以外の表がないのは、API の ID の取り違えなので止める
    */
    if (!tables.includes(tableName)) {
      if (!model.startsWith("Cert")) throw new Error(`表 ${tableName} が見つかりません`);
      console.log(`  ${model} の表は AWS にないので、0件とします`);
    }
    const items = tables.includes(tableName) ? await scanAll(tableName) : [];
    writeFileSync(join(out, `${model}.json`), JSON.stringify(items));
    counts[model] = items.length;
  }
  const users = await listCognitoUsers(poolId);
  writeFileSync(join(out, "users.json"), JSON.stringify(users));
  counts.users = users.length;
  writeFileSync(join(out, "counts.json"), JSON.stringify({ exportedAt: new Date().toISOString(), apiId, counts }, null, 2));

  console.log("書き出した件数：");
  for (const [k, v] of Object.entries(counts)) console.log(`  ${k}: ${v}`);
}

main().catch((e: unknown) => {
  console.error((e as Error).message);
  process.exit(1);
});
