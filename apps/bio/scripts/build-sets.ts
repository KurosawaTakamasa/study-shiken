/*
  ================================================================
  回の組を作る（npm run content:build-sets）
  ================================================================
  使い方：cd apps/bio && npm run content:build-sets
          npm run content:build-sets -- --allow-draft   （下書きでも「見本の回」を作る。公開の前に画面を確かめるとき）

  content/questions/ のすべての問題から、模擬試験と章別の練習の回を組み、content/sets/sets.json に書きます。
  あわせて、すべての問題の body と key を1つにまとめた content/sets/pool.json も書きます
  （画面のサーバーが import で取り込むファイル。Cloudflare Workers ではディスクから1問ずつ読めないため。src/lib/questions.server.ts の説明）。
  問題のファイルを直したら、回を変えないときでも、このコマンドで pool.json を作り直してください
  （古いままだと、単体テスト scripts/pool.test.ts が失敗して知らせます）。
  組み方は packages/bio-core/src/sets.ts の buildSets（模擬試験は6分野の中問がそろったときだけ・すでにある回は変えない）。
  今ある sets.json を「前の回の組」として渡すので、問題を足して作り直しても、すでにある回の中身は変わりません。

  作ったあとは npm run content:check で、回の中の問題がそろっているか、preview の印があるかを確かめてください。
*/
import fs from "node:fs";
import path from "node:path";

import { partMaxPoints } from "@study-shiken/bio-core/grading";
import { buildSets, type BioSet, type PoolItem } from "@study-shiken/bio-core/sets";

import { loadAllQuestions, POOL_FILE, SETS_FILE, type PoolFile } from "./lib/content";

const allowDraft = process.argv.includes("--allow-draft");

// 問題の一覧から、回を組むのに要る情報だけを取り出す（正解・解説は sets.json に入れない）
const pool: PoolItem[] = [];
// 画面のサーバーが取り込む、すべての問題の body と key（pool.json に書く）
const poolFile: PoolFile = { questions: {} };
for (const q of loadAllQuestions()) {
  if (!q.body || !q.key) {
    console.error(`${q.id}：${q.error}（content:check で直してください）`);
    process.exit(1);
  }
  pool.push({
    id: q.id,
    field: q.body.field,
    style: q.body.style,
    status: q.body.status,
    points: q.key.parts.reduce((s, p) => s + partMaxPoints(p), 0),
    marks: q.body.parts.reduce((s, p) => s + p.marks, 0),
    overlapWith: q.key.overlapWith,
    excluded: !!q.key.exclude,
  });
  poolFile.questions[q.id] = { body: q.body, key: q.key };
}

const previous: BioSet[] = fs.existsSync(SETS_FILE) ? (JSON.parse(fs.readFileSync(SETS_FILE, "utf8")) as { sets: BioSet[] }).sets : [];
const { sets, warnings } = buildSets(pool, { allowDraft, previous });

fs.mkdirSync(path.dirname(SETS_FILE), { recursive: true });
fs.writeFileSync(SETS_FILE, `${JSON.stringify({ sets }, null, 2)}\n`);
fs.writeFileSync(POOL_FILE, `${JSON.stringify(poolFile, null, 2)}\n`);

for (const w of warnings) console.warn(`注意：${w}`);
console.log(`回 ${sets.length} 個を書きました（${path.relative(process.cwd(), SETS_FILE)}）`);
console.log(`問題 ${Object.keys(poolFile.questions).length} 問をまとめました（${path.relative(process.cwd(), POOL_FILE)}）`);
for (const s of sets) console.log(`  ${s.id}\t${s.title}\t${s.markCount} マーク・${s.maxPoints} 点${s.preview ? "\t（見本）" : ""}`);
