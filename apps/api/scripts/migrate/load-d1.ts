/*
  ================================================================
  書き出した記録を D1 に入れて、件数を照らし合わせる（Cloudflare 移行の CF-9・CF-10。計画書の6章の2・3）
  ================================================================
  export-aws.ts が書き出したフォルダを読み、lib/transform.ts で D1 の行に直して、
  `cf d1 raw` で Cloudflare の D1 に入れます。入れたあと、表ごとの件数を数えて、書き出した件数と比べます。

  ■ 使い方
    npx tsx scripts/migrate/load-d1.ts --in <書き出したフォルダ> --d1-id <D1 の ID> [--reset] [--dry-run]
      --reset    … 入れる前に、記録の16の表を空にする（dev で練習をやり直すとき。利用者の表は消さない）
      --dry-run  … D1 には何も送らず、直した結果の件数と、知らない項目だけを表示する
    本番の D1（cloudflare.config.ts の PRODUCTION_D1_ID）に入れるときは、さらに --production が要ります（取り違えを防ぐため）。

  ■ やり直しても重ならない
    記録の行は INSERT OR REPLACE（同じ id なら置きかえ）、利用者は「同じ id なら書きかえ」で入れます。
    何回流しても、同じ記録が2つになることはありません（切り替えの日に、差分を取り直して流し直せる）。

  ■ ログに出すもの
    件数と表の名前だけ。メールアドレスや記録の中身は出しません。
*/

import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs, promisify } from "node:util";

import {
  chunkStatements,
  insertSql,
  sqlLiteral,
  TABLE_NAMES,
  transformTable,
  transformUsers,
  upsertUserSql,
  type CognitoUser,
  type DynamoItem,
  type Row,
} from "./lib/transform";

/** dev の D1（cloudflare.config.ts の DEV_D1_ID と同じ） */
const DEV_D1_ID = "b25c5337-08a5-4fa6-9d4e-6a41751425f2";

const { values } = parseArgs({
  options: {
    in: { type: "string" },
    "d1-id": { type: "string" },
    reset: { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
    production: { type: "boolean", default: false },
  },
});

/** D1 に SQL を送り、文ごとの結果の行を返す */
async function d1Raw(d1Id: string, sql: string): Promise<unknown[][][]> {
  const { stdout } = await promisify(execFile)("npx", ["cf", "d1", "raw", d1Id, "--sql", sql, "--quiet"], {
    maxBuffer: 50 * 1024 * 1024,
  });
  const json = JSON.parse(stdout) as { success?: boolean; results?: { rows: unknown[][] } }[];
  if (json.some((r) => r.success === false)) throw new Error("D1 が SQL を受け付けませんでした");
  return json.map((r) => r.results?.rows ?? []);
}

/** 1つの数を返す SQL を送る */
async function countOf(d1Id: string, sql: string): Promise<number> {
  const rows = await d1Raw(d1Id, sql);
  return Number(rows[0]?.[0]?.[0] ?? 0);
}

async function main(): Promise<void> {
  if (!values.in) throw new Error("--in（書き出したフォルダ）が要ります");
  const dir = resolve(values.in);
  const read = <T>(name: string): T => JSON.parse(readFileSync(join(dir, name), "utf8")) as T;

  // 1. 直す
  const statements: string[] = [];
  const expected: Record<string, number> = {};
  const expectedRows: Record<string, Row[]> = {};
  let problems = 0;
  for (const table of TABLE_NAMES) {
    const { rows, unknownFields } = transformTable(table, read<DynamoItem[]>(`${table}.json`));
    expected[table] = rows.length;
    expectedRows[table] = rows;
    for (const [field, n] of Object.entries(unknownFields)) {
      console.warn(`  注意：${table} に D1 にない項目 ${field} が ${n} 件あります（捨てます）`);
      problems++;
    }
    for (const row of rows) statements.push(insertSql(table, row));
  }
  const users = transformUsers(read<CognitoUser[]>("users.json"));
  expected.user = users.rows.length;
  for (const s of users.skipped) console.log(`  利用者：${s.reason} … ${s.count} 人`);
  const userStatements = users.rows.map(upsertUserSql);

  // 記録の userId のうち、移す利用者にいないもの（退会した人など）を数える
  const userIds = new Set(users.rows.map((r) => r.id));
  for (const table of TABLE_NAMES.filter((t) => t !== "ShareCard" && t !== "SnsPostLog")) {
    const orphans = transformTable(table, read<DynamoItem[]>(`${table}.json`)).rows.filter(
      (r) => r.userId !== "deleted" && !userIds.has(r.userId as string),
    ).length;
    if (orphans > 0) console.warn(`  注意：${table} の ${orphans} 件は、移す利用者にいない userId の記録です（そのまま入れます）`);
  }

  console.log("入れる件数：");
  for (const [k, v] of Object.entries(expected)) console.log(`  ${k}: ${v}`);
  if (values["dry-run"]) {
    console.log(`D1 には送っていません（--dry-run）。注意 ${problems} 件`);
    return;
  }

  // 2. 入れる先を確かめる
  const d1Id = values["d1-id"];
  if (!d1Id) throw new Error("--d1-id が要ります");
  if (d1Id !== DEV_D1_ID && !values.production) throw new Error("dev ではない D1 に入れるときは --production を付けてください");

  // 3. 入れる（利用者が先。記録の表は user を参照していないが、順番をそろえておく）
  if (values.reset) {
    await d1Raw(d1Id, TABLE_NAMES.map((t) => `DELETE FROM "${t}";`).join("\n"));
    console.log("記録の16の表を空にしました");
  }
  const chunks = chunkStatements([...userStatements, ...statements]);
  for (const [i, chunk] of chunks.entries()) {
    await d1Raw(d1Id, chunk);
    console.log(`  送った：${i + 1} / ${chunks.length}`);
  }

  // 4. 照らし合わせる
  let mismatch = 0;
  console.log("照らし合わせ（書き出し → D1）：");
  for (const table of TABLE_NAMES) {
    const n = await countOf(d1Id, `SELECT COUNT(*) FROM "${table}";`);
    // --reset なしだと、dev にもともとあった行も数えるので「以上」で見る
    const ok = values.reset ? n === expected[table] : n >= expected[table];
    if (!ok) mismatch++;
    console.log(`  ${ok ? "OK" : "NG"} ${table}: ${expected[table]} → ${n}`);
  }
  let found = 0;
  const ids = [...userIds] as string[];
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    found += await countOf(d1Id, `SELECT COUNT(*) FROM "user" WHERE "id" IN (${part.map((id) => `'${id.replaceAll("'", "''")}'`).join(", ")});`);
  }
  if (found !== ids.length) mismatch++;
  console.log(`  ${found === ids.length ? "OK" : "NG"} user（移した人）: ${ids.length} → ${found}`);
  if (mismatch > 0) throw new Error(`件数の合わない表が ${mismatch} つあります`);
  console.log("件数はすべて合いました");

  // 5. 中身を1行ずつ照らし合わせる（件数が合っても、値が崩れていないかは分からないため）
  let diff = 0;
  for (const table of TABLE_NAMES) {
    const rows = expectedRows[table];
    if (rows.length === 0) continue;
    const columns = Object.keys(rows[0]);
    const byId = new Map(rows.map((r) => [r.id as string, r]));
    const ids = [...byId.keys()];
    let tableDiff = 0;
    for (let i = 0; i < ids.length; i += 100) {
      const part = ids.slice(i, i + 100);
      const sql = `SELECT ${columns.map((c) => `"${c}"`).join(", ")} FROM "${table}" WHERE "id" IN (${part.map(sqlLiteral).join(", ")});`;
      const [found] = await d1Raw(d1Id, sql);
      for (const values of found) {
        const want = byId.get(values[0] as string);
        if (!want || columns.some((c, j) => (values[j] ?? null) !== want[c])) tableDiff++;
      }
      tableDiff += part.length - found.length;
    }
    if (tableDiff > 0) console.warn(`  NG ${table}：中身の違う行が ${tableDiff} 件`);
    diff += tableDiff;
  }
  if (diff > 0) throw new Error(`中身の違う行が ${diff} 件あります`);
  console.log("中身もすべて合いました（記録の表の全部の行・全部の項目）");
}

main().catch((e: unknown) => {
  console.error((e as Error).message);
  process.exit(1);
});
