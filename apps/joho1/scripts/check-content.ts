/*
  ================================================================
  問題の形式チェック（npm run content:check）
  ================================================================
  使い方（apps/joho1 で）：
    npm run content:check                    … すべての問題を確かめ、状態・分野・大問の型・論点の表を出す
    npm run content:check -- j1-0001 j1-0002 … 指定した問題だけを確かめる（問題を作りながら1問ずつ確かめるとき）

  1つでもエラーがあれば、最後に失敗（終了コード 1）で終わります。
  確かめる中身は packages/joho1-core/src/check.ts の説明を見てください。
  あわせて、回の一覧（content/sets/sets.json）が今の問題と合っているかも確かめます（npm run content:build-sets -- --check と同じ）。
*/

import { checkQuestion } from "@study-shiken/joho1-core/check";
import { AREAS } from "@study-shiken/joho1-core/topics";

import { readQuestions } from "./content-files";
import { buildFiles } from "./build-sets";

const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const { pairs, errors: fileErrors } = readQuestions();
const targets = only.length > 0 ? pairs.filter((p) => only.includes(p.body.id)) : pairs;
const errors = only.length > 0 ? [] : [...fileErrors];
for (const id of only) if (!pairs.some((p) => p.body.id === id)) errors.push(`${id}：問題のファイルがありません`);

for (const { body, key } of targets) errors.push(...checkQuestion(body, key));

// ── 表：状態・大問の型・分野・論点 ──
const count = <T extends string | number>(values: T[]) => {
  const m = new Map<T, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0])));
};
console.log(`問題の数：${targets.length}`);
console.log(`状態　　：${count(targets.map((p) => p.body.status)).map(([k, v]) => `${k} ${v}`).join("、")}`);
console.log(
  `大問の型：${count(targets.map((p) => (p.body.kind === "shomon" ? "第1問の小問" : `第${p.body.slot}問`)))
    .map(([k, v]) => `${k} ${v}`)
    .join("、")}`,
);
console.log(`分野　　：${AREAS.map((a) => `(${a.id}) ${targets.filter((p) => p.body.area === a.id).length}`).join("、")}`);
console.log(`論点　　：${count(targets.map((p) => p.body.topics[0])).map(([k, v]) => `${k} ${v}`).join("、")}`);

// ── 回の一覧が、今の問題と合っているか（全部を確かめるときだけ） ──
if (only.length === 0) {
  const built = buildFiles();
  errors.push(...built.errors);
  if (built.errors.length === 0 && !built.upToDate) {
    errors.push("content/sets/sets.json・content/pool.json が今の問題と合っていません。npm run content:build-sets を動かしてください");
  }
}

if (errors.length > 0) {
  console.error(`\nエラー ${errors.length} 件：`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log("\nエラーはありません。");
