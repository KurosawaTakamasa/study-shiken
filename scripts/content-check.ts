/*
  ================================================================
  問題プールの形式チェック（npm run content:check）
  ================================================================
  content/questions/body/ と key/ のすべてのファイルを読み込み、形式の誤りを探します。
  最後に、分野・難易度ごとの問題数の表を表示します。
  チェックの中身は lib/content-rules.ts にあります。
  M1.5 から、SNS の配信専用の問題（content/sns/body・key）と、配信の予定（content/sns/queue.json）も確かめます
  （ルールは shared/sns.ts の checkSnsQueue）。
  M3 から、セットのファイル（content/sets/sets.json）が構成ルールを守っているかも確かめます
  （ルールは shared/set-builder.ts の checkSets）。問題を廃棄したのにセットを作り直し忘れた、などに気づけます。

  エラーが1つでもあれば、終了コード 1（失敗）で終わります。
  終了コード＝プログラムが終わるときに返す数字で、0 が成功、それ以外が失敗の意味です。
  CI（自動テストのしくみ）やほかのスクリプトが「チェックが通ったか」を判断するのに使います。
*/

import path from "node:path";

import fs from "node:fs";

import { checkSets, toPool } from "../shared/set-builder";
import { setsFileSchema } from "../shared/types/set-schema";

import { checkSnsQueue, snsImageProblems, snsQueueSchema } from "../shared/sns";

import {
  BODY_DIR,
  KEY_DIR,
  SETS_FILE,
  SNS_BODY_DIR,
  SNS_KEY_DIR,
  SNS_QUEUE_FILE,
  listJsonNames,
  readJson,
} from "./lib/content-files";
import { buildSummary, checkPool, type LoadedFile } from "./lib/content-rules";

/** フォルダの中の JSON ファイルをすべて読み込む。JSON として読めないファイルはエラーに入れる */
function loadDir(dir: string, label: string, errors: string[]): LoadedFile[] {
  const files: LoadedFile[] = [];
  for (const name of listJsonNames(dir)) {
    try {
      files.push({ name, data: readJson(path.join(dir, `${name}.json`)) });
    } catch (e) {
      // try / catch ＝ 中でエラーが起きても止まらずに、catch の中の処理に進むしくみ
      errors.push(`${label}/${name}.json：JSON として読めません（${(e as Error).message}）`);
    }
  }
  return files;
}

function main(): void {
  const readErrors: string[] = [];
  const bodyFiles = loadDir(BODY_DIR, "body", readErrors);
  const keyFiles = loadDir(KEY_DIR, "key", readErrors);

  const result = checkPool(bodyFiles, keyFiles);
  const errors = [...readErrors, ...result.errors];
  // ここまでに見つかった「読めないファイル」の数（このあと SNS の分を足すとき、二重に数えないために覚えておく）
  const poolReadErrorCount = readErrors.length;

  // セットのファイル（なければ「作っていない」というエラー）
  if (!fs.existsSync(SETS_FILE)) {
    errors.push("content/sets/sets.json がありません（npm run content:build-sets で作ります）");
  } else {
    const parsed = setsFileSchema.safeParse(readJson(SETS_FILE));
    if (!parsed.success) {
      errors.push(`content/sets/sets.json の形が違います（${parsed.error.message}）`);
    } else {
      for (const e of checkSets(parsed.data.sets, toPool(result.bodies))) errors.push(`sets.json：${e}`);
    }
  }

  /*
    SNS の配信専用の問題と、配信の予定（M1.5）。
    問題プールとは別に確かめる（ID の形が sns-0001 で、セットや分野の表には入れないため）。
    警告は、問題プールの警告と一緒に下でまとめて表示する。
  */
  const snsBodyFiles = loadDir(SNS_BODY_DIR, "sns/body", readErrors);
  const snsKeyFiles = loadDir(SNS_KEY_DIR, "sns/key", readErrors);
  const sns = checkPool(snsBodyFiles, snsKeyFiles, "sns");
  errors.push(...readErrors.slice(poolReadErrorCount), ...sns.errors.map((e) => `sns：${e}`));
  result.warnings.push(...sns.warnings);
  // 投稿の画像（1枚）に収まる形か。収まらない問題は、投稿すると文字が切れてしまう
  for (const body of sns.bodies) {
    for (const problem of snsImageProblems(body)) errors.push(`sns：${body.id}：${problem}`);
  }

  if (fs.existsSync(SNS_QUEUE_FILE)) {
    const parsed = snsQueueSchema.safeParse(readJson(SNS_QUEUE_FILE));
    if (!parsed.success) {
      errors.push(`content/sns/queue.json の形が違います（${parsed.error.message}）`);
    } else {
      const statusOf = (id: string) => sns.bodies.find((b) => b.id === id)?.status;
      for (const e of checkSnsQueue(parsed.data, statusOf)) errors.push(`sns/queue.json：${e}`);
    }
  }

  for (const line of buildSummary(result.bodies)) console.log(line);
  console.log("");

  /*
    警告は件数が多くなりやすい（例えば、全問に同じ警告が出ることがある）ので、
    同じ内容の警告は1行にまとめて件数だけを表示する。
  */
  if (result.warnings.length > 0) {
    const grouped = new Map<string, number>();
    for (const w of result.warnings) {
      const message = w.slice(w.indexOf("：") + 1); // 「alg-0001：」の部分を除いた内容
      grouped.set(message, (grouped.get(message) ?? 0) + 1);
    }
    console.log(`警告 ${result.warnings.length} 件`);
    for (const [message, n] of grouped) console.log(`  - ${message}（${n} 問）`);
  }

  if (errors.length > 0) {
    console.error(`エラー ${errors.length} 件`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log(`エラーなし（${bodyFiles.length} 問。セットも構成ルールどおり。SNS の配信専用の問題 ${snsBodyFiles.length} 問）`);
}

main();
