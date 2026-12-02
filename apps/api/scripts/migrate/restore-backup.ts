/*
  ================================================================
  R2 の控え（src/scheduled/backup.ts が週1回作る）から、D1 に戻す
  ================================================================
  ふだんは使いません。D1 の中身を失ったとき・Time Travel（30日前まで戻せるしくみ）で戻せないときの最後の手段です。

  ■ 使い方
    1. 控えを手元に取ってくる（個人の情報が入るので、リポジトリの外に置き、終わったら消す）
         npx cf r2 objects get study-shiken-backup d1/2026-12-07.json.gz --file /tmp/backup.json.gz
       （命令の名前は cf cli search "download an object from an R2 bucket" で確かめる）
    2. 中身を見るだけ：npx tsx scripts/migrate/restore-backup.ts --file /tmp/backup.json.gz --dry-run
    3. 戻す：npx tsx scripts/migrate/restore-backup.ts --file /tmp/backup.json.gz --d1-id <D1 の ID> [--production]

  ■ 戻し方
    行を INSERT OR REPLACE で入れる（同じ id の行は、控えの中身で置きかわる。控えにない新しい行は残る）。
    利用者（user）だけは、load-d1.ts と同じく「同じ id なら書きかえ」で入れる（REPLACE だとパスワードの記録が cascade で消えるため）。
    本番の D1 に戻すときは、取り違えを防ぐため --production が要る。
*/

import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { parseArgs, promisify } from "node:util";

import type { BackupFile } from "../../src/scheduled/backup";
import { chunkStatements, insertSql, upsertUserSql, type Row } from "./lib/transform";

const DEV_D1_ID = "b25c5337-08a5-4fa6-9d4e-6a41751425f2";

const { values } = parseArgs({
  options: {
    file: { type: "string" },
    "d1-id": { type: "string" },
    "dry-run": { type: "boolean", default: false },
    production: { type: "boolean", default: false },
  },
});

/**
 * 控えを、D1 に流す SQL の文にする（テストでも使う）。
 *
 * @param file 控えの中身
 * @returns 文の一覧（利用者が先）
 */
export function restoreStatements(file: BackupFile): string[] {
  const out: string[] = [];
  for (const row of file.tables.user ?? []) out.push(upsertUserSql(row as Row));
  for (const [table, rows] of Object.entries(file.tables)) {
    if (table === "user") continue;
    for (const row of rows) out.push(insertSql(table, row as Row));
  }
  return out;
}

async function main(): Promise<void> {
  if (!values.file) throw new Error("--file（控えのファイル）が要ります");
  const file = JSON.parse(gunzipSync(readFileSync(values.file)).toString("utf8")) as BackupFile;
  console.log(`控えの日時：${file.createdAt}`);
  for (const [t, rows] of Object.entries(file.tables)) console.log(`  ${t}: ${rows.length}`);
  if (values["dry-run"]) return;

  const d1Id = values["d1-id"];
  if (!d1Id) throw new Error("--d1-id が要ります");
  if (d1Id !== DEV_D1_ID && !values.production) throw new Error("dev ではない D1 に戻すときは --production を付けてください");
  const chunks = chunkStatements(restoreStatements(file));
  for (const [i, sql] of chunks.entries()) {
    await promisify(execFile)("npx", ["cf", "d1", "raw", d1Id, "--sql", sql, "--quiet"], { maxBuffer: 50 * 1024 * 1024 });
    console.log(`  送った：${i + 1} / ${chunks.length}`);
  }
  console.log("戻しました");
}

// テストから import したときは動かさない（このファイルを直接動かしたときだけ main を呼ぶ）
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e: unknown) => {
    console.error((e as Error).message);
    process.exit(1);
  });
}
