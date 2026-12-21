/*
  ================================================================
  検証の照合（npm run content:compare -w @study-shiken/cert-content -- <clf|saa|aib|gk|pyj|dva> <バッチ名> [--apply]）
  ================================================================
  検証の担当が書いた apps/<試験>/content/verify/<バッチ名>/answers.json を、key の正解と比べ、
  同じフォルダに report.md を書きます（比べ方は src/verify.ts）。

  --apply を付けると、合格の問題（答えが一致し、指摘がなく、自信が low でない）の body の status を
  draft から reviewed に書き換えます。回に入れて Lambda に同梱できるのは reviewed・published だけです（CLAUDE.md のルール6）。
  付けないときは、報告を書くだけでファイルの状態は変えません（先に報告を読んで確かめられるように）。

  なぜスクリプトで比べるのか：検証の担当が key を開くと、正解を見たうえで「合っている」と判断してしまい、
  検証の意味がなくなるためです（基本情報の照合スクリプト tools/verify/compare.py と同じ考え方）。
*/
import fs from "node:fs";
import path from "node:path";

import { parseExamId } from "@study-shiken/cert-core/exam-spec";
import type { Label } from "@study-shiken/cert-core/types";

import { contentPaths, loadBatch, readJson } from "../src/content";
import { compareAnswers, reportMarkdown, type VerifyAnswer } from "../src/verify";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const [examArg, batchName] = args.filter((a) => a !== "--apply");
const exam = parseExamId(examArg);
if (!exam || !batchName) {
  console.error("使い方：npm run content:compare -w @study-shiken/cert-content -- <clf|saa|aib|gk|pyj|dva> <バッチ名> [--apply]");
  process.exit(2);
}
const p = contentPaths(exam);
const batch = loadBatch(exam, batchName);
const dir = path.join(p.verify, batchName);
const answers = readJson(path.join(dir, "answers.json")) as VerifyAnswer[];
const keys = Object.fromEntries(
  batch.questionIds.map((id) => [id, (readJson(path.join(p.key, `${id}.json`)) as { answer: Label[] }).answer]),
);

const rows = compareAnswers(batch.questionIds, answers, keys);
fs.writeFileSync(path.join(dir, "report.md"), reportMarkdown(batchName, rows));
console.log(`report.md を書きました：${path.relative(process.cwd(), path.join(dir, "report.md"))}`);
console.log(`合格 ${rows.filter((r) => r.pass).length} 問・要確認 ${rows.filter((r) => !r.pass).map((r) => r.id).join("・") || "なし"}`);

if (apply) {
  for (const r of rows.filter((x) => x.pass)) {
    const file = path.join(p.body, `${r.id}.json`);
    const body = readJson(file) as { status: string };
    if (body.status !== "draft") continue; // すでに reviewed・published のものは触らない
    body.status = "reviewed";
    fs.writeFileSync(file, `${JSON.stringify(body, null, 2)}\n`);
    console.log(`${r.id}：reviewed にしました`);
  }
}
