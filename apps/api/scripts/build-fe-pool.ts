/*
  ================================================================
  基本情報の問題を API に同梱するファイルを作り直す（Cloudflare 移行の CF-4）
  ================================================================
  使い方：cd apps/api && npm run content:build-fe-pool
  基本情報の問題（apps/fe/content）を直したり、セットを作り直したりしたら、これを流してからコミットします。
  流し忘れると、テスト（tests/fe-pool.test.ts）が「食い違っている」と知らせます。
  中身の決め方（本番に出す問題だけ）は scripts/lib/fe-pool.ts に書いてあります。
*/

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { buildFePool, FE_POOL_FILE, serializeFePool } from "./lib/fe-pool";

const pool = buildFePool();
mkdirSync(dirname(FE_POOL_FILE), { recursive: true });
writeFileSync(FE_POOL_FILE, serializeFePool(pool), "utf8");
console.log(`書きました：セット ${pool.sets.length}・問題 ${Object.keys(pool.bodies).length}（${FE_POOL_FILE}）`);
