/*
  ================================================================
  問題・正解・セットを DynamoDB に投入する（npm run seed）
  ================================================================
  content/questions/ の問題本文（body）・正解と解説（key）と、仮のセット（legacy-map.json）を、
  バックエンドのテーブル（Question・QuestionKey・ExamSet）に書き込みます。

  使い方：
    npm run seed                                   … sandbox に投入（amplify_outputs.json のテーブル）
    npm run seed -- --target production --outputs <本番の amplify_outputs.json> --yes
                                                   … 本番に投入（reviewed／published の問題だけ）

  ■ 本番への投入について
    - 本番に入れるのは reviewed／published の問題だけです（CLAUDE.md の「絶対に守るルール」6）。
      判断は lib/seed-plan.ts の planSeed で行い、単体テストで確かめています。
    - 本番への投入は開発者が確認してから行う操作なので、--yes を付けないと実行しません。
    - amplify_outputs.json の backendType が sandbox なのに --target production を指定した場合
      （またはその逆）は、取り違えなので止めます。

  ■ 書き込み方
    同じ ID の項目は上書きします（何回実行しても同じ結果になる）。
    プールから消した問題の項目は、テーブルに残ります（消すのは別の作業として行う）。
    AWS の認証情報は、開発者の AWS CLI のもの（`aws login` でログインしたもの）を使います。
*/

import path from "node:path";

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { BatchWriteCommand, DynamoDBDocumentClient, type BatchWriteCommandOutput } from "@aws-sdk/lib-dynamodb";
import { z } from "zod";

import { questionBodySchema, questionKeySchema } from "../shared/types/question-schema";

import { readAmplifyOutputs } from "./lib/amplify-outputs";
import { BODY_DIR, KEY_DIR, LEGACY_MAP_FILE, listJsonNames, readJson } from "./lib/content-files";
import { planSeed, type LegacySet, type SeedTarget } from "./lib/seed-plan";

/** コマンドラインの引数（--target など）を読む */
function parseArgs(argv: string[]): { target: SeedTarget; outputs?: string; yes: boolean } {
  const get = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const target = get("--target") ?? "sandbox";
  if (target !== "sandbox" && target !== "production") throw new Error("--target は sandbox か production です");
  return { target, outputs: get("--outputs"), yes: argv.includes("--yes") };
}

const legacyMapSchema = z.object({
  sets: z.array(
    z.object({
      id: z.string(),
      group: z.enum(["sample", "mini", "full"]),
      title: z.string(),
      minutes: z.number().int().positive(),
      questionIds: z.array(z.string()).min(1),
    }),
  ),
});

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
  const isSandbox = outputs.custom.backendType === "sandbox";
  if (args.target === "sandbox" && !isSandbox) {
    throw new Error(`amplify_outputs.json は sandbox のものではありません（${outputs.custom.backendType}）`);
  }
  if (args.target === "production" && isSandbox) {
    throw new Error("--target production なのに、amplify_outputs.json が sandbox のものです");
  }

  // 問題ファイルを読み、形を確かめる（壊れたファイルを DB に入れないため）
  const bodies = listJsonNames(BODY_DIR).map((n) => questionBodySchema.parse(readJson(path.join(BODY_DIR, `${n}.json`))));
  const keys = listJsonNames(KEY_DIR).map((n) => questionKeySchema.parse(readJson(path.join(KEY_DIR, `${n}.json`))));
  const sets: LegacySet[] = legacyMapSchema.parse(readJson(LEGACY_MAP_FILE)).sets;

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
  console.log("投入が終わりました。");
}

main().catch((e: unknown) => {
  console.error((e as Error).message);
  process.exit(1);
});
