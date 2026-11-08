/*
  ================================================================
  バッチの問題をまとめて「reviewed（開発者が確認済み）」にするスクリプト
  ================================================================
  使い方（リポジトリの直下で実行します）：
    npm run content:review -- batch-20261108-01

  いつ使うか（docs/spec/06-question-pool.md 4章の「6. 目視」）：
    開発者がバッチの問題を抜き取りで目視確認し、問題がなかったときに実行します。
    そのバッチのうち status が verified（AI の検証を通った）の問題だけを reviewed にします。
    reviewed の問題だけが、本番の DB に投入できます（CLAUDE.md の「絶対に守るルール」6）。
*/

import path from "node:path";

import { questionBodySchema } from "../shared/types/question-schema";
import type { QuestionBody } from "../shared/types/question";
import { batchSchema, planReview } from "./lib/batch";
import { BATCHES_DIR, BODY_DIR, listJsonNames, readJson, writeJson } from "./lib/content-files";

function main(): void {
  const batchName = process.argv[2];
  if (!batchName) {
    console.error("使い方: npm run content:review -- <バッチ名>");
    process.exit(1);
  }

  // バッチファイルを読んで、形を確かめる
  const batch = batchSchema.parse(readJson(path.join(BATCHES_DIR, `${batchName}.json`)));

  // 問題本文を読む（スキーマで確かめてから使う。parse は形が違えばエラーで止まる）
  const existing = new Set(listJsonNames(BODY_DIR));
  const bodies = new Map<string, QuestionBody>();
  for (const id of batch.questionIds) {
    if (!existing.has(id)) continue;
    bodies.set(id, questionBodySchema.parse(readJson(path.join(BODY_DIR, `${id}.json`))));
  }

  const plan = planReview(batch.questionIds, (id) => bodies.get(id)?.status);

  // verified の問題だけ status を reviewed にして書き戻す（ほかの項目は変えない）
  for (const id of plan.promote) {
    const body = bodies.get(id)!; // 「!」＝ここでは必ず値があると TypeScript に伝える（planReview が保証）
    writeJson(path.join(BODY_DIR, `${id}.json`), { ...body, status: "reviewed" });
  }

  console.log(`${batch.name}：${plan.promote.length} 問を reviewed にしました。`);
  if (plan.skip.length > 0) {
    console.log("次の問題は verified ではないため、変えていません：");
    for (const s of plan.skip) console.log(`  - ${s.id}（${s.status}）`);
  }
}

main();
