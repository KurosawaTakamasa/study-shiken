/*
  ================================================================
  バッチの問題をまとめて「reviewed（開発者が確認済み）」にするスクリプト
  ================================================================
  使い方（リポジトリの直下で実行します）：
    npm run content:review -- batch-20261108-01
    npm run content:review -- batch-20261108-01 --dry-run   … 変わる問題を表示するだけ（ファイルは変えない）

  いつ使うか（docs/spec/06-question-pool.md 4章の「6. 目視」）：
    開発者がバッチの問題を抜き取りで目視確認し、問題がなかったときに実行します。
    そのバッチのうち status が verified（AI の検証を通った）の問題だけを reviewed にします。
    reviewed の問題だけが、本番の DB に投入できます（CLAUDE.md の「絶対に守るルール」6）。
*/

import path from "node:path";

import { questionBodySchema } from "../shared/types/question-schema";
import type { QuestionBody } from "../shared/types/question";
import { batchSchema, parseReviewArgs, planReview } from "./lib/batch";
import { BATCHES_DIR, BODY_DIR, listJsonNames, readJson, writeJson } from "./lib/content-files";

function main(): void {
  /*
    引数を読む。知らないオプションが付いていたら、何も書き換えずに止める（parseReviewArgs の説明を参照）。
    process.argv の [0] は node、[1] はこのスクリプトのパスなので、[2] から後を渡す。
  */
  const args = parseReviewArgs(process.argv.slice(2));
  if (!args.ok) {
    console.error(args.error);
    process.exit(1);
  }
  const { batchName, dryRun } = args;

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

  /*
    --dry-run のときは、reviewed になる予定の問題を表示するだけで、ファイルは書き換えない。
    実行する前に「どの問題が変わるか」を確かめるために使う。
  */
  if (dryRun) {
    console.log(`${batch.name}（試しの実行。ファイルは変えていません）：次の ${plan.promote.length} 問が reviewed になります。`);
    for (const id of plan.promote) console.log(`  - ${id}`);
    if (plan.skip.length > 0) {
      console.log("次の問題は verified ではないため、変わりません：");
      for (const s of plan.skip) console.log(`  - ${s.id}（${s.status}）`);
    }
    return;
  }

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
