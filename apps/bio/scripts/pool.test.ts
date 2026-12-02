/*
  まとめた問題のファイル（content/sets/pool.json）が、1問ずつのファイル（content/questions/body・key）と同じ中身かの単体テスト。

  画面のサーバーは、1問ずつのファイルではなく pool.json を取り込んで使います
  （Cloudflare Workers にはディスクがなく、動いている最中にファイルを読めないため。src/lib/questions.server.ts の説明）。
  pool.json は npm run content:build-sets で作るので、問題を直したあとに作り直し忘れると、画面が古い問題のままになります。
  それを、このテスト（npm run test）で気づけるようにします。失敗したら、npm run content:build-sets を動かしてください。
*/
import fs from "node:fs";

import { expect, test } from "vitest";

import { loadAllQuestions, POOL_FILE, type PoolFile } from "./lib/content";

test("content/sets/pool.json が、1問ずつのファイルと同じ中身（違ったら npm run content:build-sets）", () => {
  const pool = (JSON.parse(fs.readFileSync(POOL_FILE, "utf8")) as PoolFile).questions;
  const expected: PoolFile["questions"] = {};
  for (const q of loadAllQuestions()) if (q.body && q.key) expected[q.id] = { body: q.body, key: q.key };
  expect(Object.keys(pool).sort()).toEqual(Object.keys(expected).sort());
  expect(pool).toEqual(expected);
});
