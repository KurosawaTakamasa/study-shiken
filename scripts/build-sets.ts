/*
  ================================================================
  模擬試験・練習のセットを組み立てる（npm run content:build-sets）
  ================================================================
  content/questions/body/ の問題から、模擬試験（最大10セット）と練習（30セット）を組み、
  content/sets/sets.json に書き出します。組み方とルールは shared/set-builder.ts にあります。

  ■ いつ実行するか
    問題プールが変わったとき（M8 で200問になったとき、問題を廃棄したときなど）。
    セットは「固定」なので、ふだんは実行しません。作り直すと、同じ「第2回」でも中身が変わり、
    利用者の前回の得点と比べられなくなるためです。作り直したら、npm run seed で DB にも入れ直します。

  ■ 書き出す前の確認
    組み立てたセットを checkSets で確かめ、ルール違反が1つでもあれば書き出さずに止めます。
*/

import path from "node:path";

import { buildSets, checkSets, toPool } from "../shared/set-builder";
import { questionBodySchema } from "../shared/types/question-schema";
import type { SetsFile } from "../shared/types/set-schema";

import { BODY_DIR, SETS_FILE, listJsonNames, readJson, writeJson } from "./lib/content-files";

function main(): void {
  // 問題本文を読み、形を確かめる（正解・解説のファイルは使わない）
  const bodies = listJsonNames(BODY_DIR).map((n) => questionBodySchema.parse(readJson(path.join(BODY_DIR, `${n}.json`))));
  const pool = toPool(bodies);

  const sets = buildSets(pool);
  const errors = checkSets(sets, pool);
  if (errors.length > 0) {
    console.error("構成ルールに合わないため、書き出しません：");
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  const file: SetsFile = {
    generatedFrom: {
      algorithm: pool.filter((q) => q.category === "algorithm").length,
      security: pool.filter((q) => q.category === "security").length,
    },
    sets,
  };
  writeJson(SETS_FILE, file);

  const count = (mode: string) => sets.filter((s) => s.mode === mode).length;
  console.log(
    `プール ${pool.length} 問（アルゴリズム ${file.generatedFrom.algorithm}・セキュリティ ${file.generatedFrom.security}）から、` +
      `模擬試験 ${count("mock")} セット・練習 ${count("practice")} セットを作りました。`,
  );
  console.log(`書き出し先：${path.relative(process.cwd(), SETS_FILE)}`);
}

main();
