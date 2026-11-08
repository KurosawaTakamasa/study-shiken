/*
  ================================================================
  問題・正解・セットを DynamoDB に投入する（npm run seed）
  ================================================================
  content/questions/ の問題本文（body）・正解と解説（key）と、セット（content/sets/sets.json）を、
  バックエンドのテーブル（Question・QuestionKey・ExamSet）に書き込みます。

  使い方：
    npm run seed                                   … sandbox に投入（amplify_outputs.json のテーブル）
    npm run seed -- --target dev --outputs <dev の amplify_outputs.json>
                                                   … Amplify Hosting の dev ブランチに投入（廃棄以外すべて）
    npm run seed -- --target production --outputs <本番の amplify_outputs.json> --yes
                                                   … 本番に投入（reviewed／published の問題だけ）

    dev・本番の amplify_outputs.json は、次の命令で作れます（<フォルダ> に書き出される）：
      npx ampx generate outputs --branch <ブランチ名> --app-id <Amplify のアプリID> --out-dir <フォルダ>

  ■ 本番への投入について
    - 本番に入れるのは reviewed／published の問題だけです（CLAUDE.md の「絶対に守るルール」6）。
      判断は lib/seed-plan.ts の planSeed で行い、単体テストで確かめています。
    - 本番への投入は開発者が確認してから行う操作なので、--yes を付けないと実行しません。
    - --target と amplify_outputs.json のバックエンド（sandbox か、どのブランチか）が合わないときは、
      取り違えなので止めます（lib/seed-plan.ts の targetMismatch。単体テストあり）。

  ■ 書き込み方
    同じ ID の項目は上書きします（何回実行しても同じ結果になる）。
    プールから消した問題の項目は、テーブルに残ります（消すのは別の作業として行う）。
    セットは、sets.json にないもの（M2 までの仮のセット「full-01」など、作り直しで消えたセット）を
    テーブルから消します。残しておくと、一覧には出ないのに URL を知っていれば開けるセットが残るためです。
    AWS の認証情報は、開発者の AWS CLI のもの（`aws login` でログインしたもの）を使います。
*/

import path from "node:path";

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  BatchWriteCommand,
  DeleteCommand,
  DynamoDBDocumentClient,
  ScanCommand,
  type BatchWriteCommandOutput,
  type ScanCommandOutput,
} from "@aws-sdk/lib-dynamodb";

import { questionBodySchema, questionKeySchema } from "../shared/types/question-schema";
import { setsFileSchema } from "../shared/types/set-schema";

import { readAmplifyOutputs } from "./lib/amplify-outputs";
import { BODY_DIR, KEY_DIR, SETS_FILE, listJsonNames, readJson } from "./lib/content-files";
import { planSeed, targetMismatch, type SeedTarget } from "./lib/seed-plan";

/** コマンドラインの引数（--target など）を読む */
function parseArgs(argv: string[]): { target: SeedTarget; outputs?: string; yes: boolean } {
  const get = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const target = get("--target") ?? "sandbox";
  if (target !== "sandbox" && target !== "dev" && target !== "production") {
    throw new Error("--target は sandbox・dev・production のどれかです");
  }
  return { target, outputs: get("--outputs"), yes: argv.includes("--yes") };
}

/**
 * テーブルにある項目の id をすべて読む（Scan ＝ テーブルを端から端まで読む命令）。
 * 1回で読める量に上限があるので、続き（LastEvaluatedKey）がなくなるまでくり返す。
 * ExamSet は数十件しかないので、Scan でも負担はほとんどない。
 */
async function scanIds(ddb: DynamoDBDocumentClient, table: string): Promise<string[]> {
  const ids: string[] = [];
  let startKey: ScanCommandOutput["LastEvaluatedKey"];
  do {
    const res: ScanCommandOutput = await ddb.send(
      new ScanCommand({ TableName: table, ProjectionExpression: "id", ExclusiveStartKey: startKey }),
    );
    for (const item of res.Items ?? []) ids.push(item.id as string);
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return ids;
}

/**
 * 項目をまとめて書き込む（BatchWrite ＝ 1回に25件まで書ける命令）。
 * 書ききれなかった分（UnprocessedItems）が返ってきたら、少し待ってから書き直す。
 */
async function batchPut(ddb: DynamoDBDocumentClient, table: string, typename: string, items: object[]) {
  const now = new Date().toISOString();
  const all = items.map((item) => ({ createdAt: now, ...item, updatedAt: now, __typename: typename }));
  for (let i = 0; i < all.length; i += 25) {
    let requests: BatchWriteCommandOutput["UnprocessedItems"] = {
      [table]: all.slice(i, i + 25).map((Item) => ({ PutRequest: { Item } })),
    };
    for (let tries = 0; requests && Object.keys(requests).length > 0; tries++) {
      if (tries >= 5) throw new Error(`${table} に書ききれませんでした`);
      if (tries > 0) await new Promise((r) => setTimeout(r, 200 * 2 ** tries)); // 待つ時間を少しずつ延ばす
      const res: BatchWriteCommandOutput = await ddb.send(new BatchWriteCommand({ RequestItems: requests }));
      requests = res.UnprocessedItems;
    }
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const outputs = readAmplifyOutputs(args.outputs ? path.resolve(args.outputs) : undefined);

  // 投入先の取り違えを防ぐ
  const mismatch = targetMismatch(args.target, outputs.custom.backendType, outputs.custom.branchName);
  if (mismatch) throw new Error(mismatch);

  // 問題ファイルを読み、形を確かめる（壊れたファイルを DB に入れないため）
  const bodies = listJsonNames(BODY_DIR).map((n) => questionBodySchema.parse(readJson(path.join(BODY_DIR, `${n}.json`))));
  const keys = listJsonNames(KEY_DIR).map((n) => questionKeySchema.parse(readJson(path.join(KEY_DIR, `${n}.json`))));
  const sets = setsFileSchema.parse(readJson(SETS_FILE)).sets;

  const plan = planSeed(bodies, keys, sets, args.target);
  console.log(`投入先：${args.target}（リージョン ${outputs.auth.aws_region}）`);
  console.log(`問題 ${plan.questions.length} 問、セット ${plan.examSets.length} 個を投入します。`);
  if (plan.skipped.length > 0) console.log(`入れない問題：${plan.skipped.length} 問（例：${plan.skipped[0].id} … ${plan.skipped[0].reason}）`);
  if (plan.errors.length > 0) {
    console.error("エラーがあるため、投入しません：");
    for (const e of plan.errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  if (args.target === "production" && !args.yes) {
    console.error("本番への投入は、内容を確かめてから --yes を付けて実行してください。");
    process.exit(1);
  }

  const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: outputs.auth.aws_region }), {
    marshallOptions: { removeUndefinedValues: true },
  });
  const t = outputs.custom.tables;
  await batchPut(ddb, t.Question, "Question", plan.questions);
  await batchPut(ddb, t.QuestionKey, "QuestionKey", plan.keys);
  await batchPut(ddb, t.ExamSet, "ExamSet", plan.examSets);

  // sets.json にないセットを消す（ファイル先頭の説明）
  const keep = new Set(plan.examSets.map((s) => s.id));
  const stale = (await scanIds(ddb, t.ExamSet)).filter((id) => !keep.has(id));
  for (const id of stale) await ddb.send(new DeleteCommand({ TableName: t.ExamSet, Key: { id } }));
  if (stale.length > 0) console.log(`sets.json にないセット ${stale.length} 個を消しました（${stale.join("、")}）。`);
  console.log("投入が終わりました。");
}

main().catch((e: unknown) => {
  console.error((e as Error).message);
  process.exit(1);
});
