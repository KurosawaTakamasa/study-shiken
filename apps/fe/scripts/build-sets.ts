/*
  ================================================================
  模擬試験・練習のセットを組み立てる（npm run content:build-sets）
  ================================================================
  content/questions/body/ の問題から、模擬試験（最大17セット）と練習（30セット）を組み、
  content/sets/sets.json に書き出します。組み方とルールは shared/set-builder.ts にあります。

  使い方：
    npm run content:build-sets                … 今のセットを残して、新しい問題で模擬試験を後ろに足す（ふだんはこちら）
    npm run content:build-sets -- --rebuild   … すべてのセットを、プールから組み直す

  ■ いつ実行するか
    問題プールに問題を足したとき（2026-11-18 の第11回、2026-11-21 の第12〜16回、2026-11-30 の第17回の追加など）。
    セットは「固定」です。作り直すと、同じ「第2回」でも中身が変わり、利用者の前回の得点と比べられなくなります。
    そこで、ふだんは今のセットに手を付けず、まだどの模擬試験にも入っていない問題で次の回を足すだけにします
    （shared/set-builder.ts の appendMockSets）。
    --rebuild（全部の組み直し）は、問題を廃棄してセットに穴があいたときなど、開発者が決めたときだけ使います。
    どちらの場合も、書き出したあとに npm run seed で DB にも入れ直します。

  ■ 書き出す前の確認
    組み立てたセットを checkSets で確かめ、ルール違反が1つでもあれば書き出さずに止めます。
*/

import fs from "node:fs";
import path from "node:path";

import { appendMockSets, buildSets, checkSets, toPool, type BuiltSet } from "../shared/set-builder";
import { questionBodySchema } from "../shared/types/question-schema";
import { setsFileSchema, type SetsFile } from "../shared/types/set-schema";

import { BODY_DIR, SETS_FILE, listJsonNames, readJson, writeJson } from "./lib/content-files";
import { writeQuestionSummaries } from "./lib/question-summaries";

function main(): void {
  // process.argv の [0] は node、[1] はこのスクリプトのパスなので、[2] から後が引数
  const rebuild = process.argv.slice(2).includes("--rebuild");

  // 問題本文を読み、形を確かめる（正解・解説のファイルは使わない）
  const bodies = listJsonNames(BODY_DIR).map((n) => questionBodySchema.parse(readJson(path.join(BODY_DIR, `${n}.json`))));
  const pool = toPool(bodies);

  /*
    今の sets.json がなければ（最初の1回）、足す元がないので、組み直しと同じにする。
    あれば、形を zod で確かめてから使う（手で書き換えて壊れていたら、ここで止まる）。
  */
  const hasFile = fs.existsSync(SETS_FILE);
  let sets: BuiltSet[];
  if (rebuild || !hasFile) {
    sets = buildSets(pool);
  } else {
    const current = setsFileSchema.parse(readJson(SETS_FILE));
    sets = appendMockSets(current.sets, pool);
  }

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
  /*
    画面がセットの「分野と難易度」の表に使う、問題の分類の一覧も作り直す（scripts/lib/question-summaries.ts）。
    Cloudflare Workers にはディスクがなく、画面は問題本文のファイルを読めないため、この一覧を import で取り込む。
  */
  writeQuestionSummaries(bodies);

  const count = (mode: string) => sets.filter((s) => s.mode === mode).length;
  console.log(
    `プール ${pool.length} 問（アルゴリズム ${file.generatedFrom.algorithm}・セキュリティ ${file.generatedFrom.security}）から、` +
      `模擬試験 ${count("mock")} セット・練習 ${count("practice")} セットにしました` +
      `（${rebuild || !hasFile ? "すべて組み直し" : "今のセットを残して足す"}）。`,
  );
  console.log(`書き出し先：${path.relative(process.cwd(), SETS_FILE)}`);
}

main();
