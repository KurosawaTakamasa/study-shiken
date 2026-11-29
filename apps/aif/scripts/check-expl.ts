/*
  ================================================================
  読みやすい形の解説（key の expl）を確かめる（npm run content:check-expl -- [問題ID ...]）
  ================================================================
  content/questions/key/aif-XXXX.json の expl が決まりどおりか（packages/aif-core/src/explanation.ts の checkExpl）を確かめ、
  エラーと、expl のある問題の数を表示します。問題 ID を渡すとその問題だけ、渡さないとすべての問題を確かめます。
  エラーがあれば終了コード 1 で終わります（作業の途中で、書いた解説の形をすぐ確かめるため）。

  同じ確認は npm run content:build-sets でも行います（崩れた解説を Lambda に同梱しないため）。
  こちらはファイルを書き換えないので、何人かが同時に作業していても安全に使えます。
*/
import fs from "node:fs";
import path from "node:path";

import { checkExpl } from "@study-shiken/aif-core/explanation";

const KEY_DIR = path.join(import.meta.dirname, "..", "content", "questions", "key");

const ids = process.argv.slice(2).filter((a) => /^aif-\d{4}$/.test(a));
const files = ids.length > 0 ? ids.map((id) => `${id}.json`) : fs.readdirSync(KEY_DIR).filter((f) => /^aif-\d{4}\.json$/.test(f));

let withExpl = 0;
const errors: string[] = [];
for (const f of files.sort()) {
  const file = path.join(KEY_DIR, f);
  if (!fs.existsSync(file)) {
    errors.push(`${f}：ファイルがありません`);
    continue;
  }
  const key = JSON.parse(fs.readFileSync(file, "utf8"));
  if (key.expl === undefined) continue;
  withExpl++;
  errors.push(...checkExpl(key.expl).map((e) => `${key.id}：${e}`));
}

console.log(`確かめた問題：${files.length} 問（expl があるもの：${withExpl} 問）`);
if (errors.length > 0) {
  console.log(errors.join("\n"));
  process.exit(1);
}
console.log("エラーなし");
