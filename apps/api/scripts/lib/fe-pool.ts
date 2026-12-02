/*
  ================================================================
  基本情報の問題を API の Worker に同梱するファイル（src/content/fe-pool.json）の中身を作る（Cloudflare 移行の CF-4）
  ================================================================
  今の AWS では、基本情報の問題・正解・セットを DynamoDB に入れていました（apps/fe/scripts/seed.ts）。
  Cloudflare では、AWS AI・CLF・SAA と同じく、プログラムに同梱します（計画書 11章「写さなかったモデル」）。
  問題を直したら、このファイルを作り直して出し直すだけで済み、DB へ投入する手順が要らなくなります。

  ■ 入れてよい問題（CLAUDE.md の「絶対に守るルール」6）
    本番に出す問題だけ（status が reviewed か published）を入れます。どれを入れるかの判断は、
    今の投入と同じ apps/fe/scripts/lib/seed-plan.ts の planSeed（target: "production"）に任せます
    （同じ判断を2か所に書くと、片方だけ直して食い違うおそれがあるため）。
    セットに、入れられない問題が1つでもあれば、作るのをやめます（エラー）。

  ■ 正解が入っている
    このファイルには正解・解説（keys）が入っています。API の Worker の中でだけ読み、画面の部品からは読みません
    （画面に正解を先に送らない。CLAUDE.md ルール1）。

  ここは「読んで、組み立てる」だけの関数です。ファイルに書くのは scripts/build-fe-pool.ts、
  「今の問題と、同梱したファイルが食い違っていないか」はテスト（tests/fe-pool.test.ts）が確かめます。
*/

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { planSeed } from "../../../fe/scripts/lib/seed-plan";
import type { BuiltSet } from "../../../fe/shared/set-builder";
import type { QuestionBody, QuestionKey } from "../../../fe/shared/types/question";
import { questionBodySchema, questionKeySchema } from "../../../fe/shared/types/question-schema";
import { setsFileSchema } from "../../../fe/shared/types/set-schema";

/** 同梱するファイルの形（src/lib/fe-content.ts が読む） */
export type FePool = {
  note: string;
  sets: BuiltSet[];
  bodies: Record<string, QuestionBody>;
  keys: Record<string, QuestionKey>;
};

/** 基本情報の問題とセットの置き場所（apps/fe/content） */
const CONTENT_DIR = join(import.meta.dirname, "..", "..", "..", "fe", "content");

/** 同梱するファイルの場所 */
export const FE_POOL_FILE = join(import.meta.dirname, "..", "..", "src", "content", "fe-pool.json");

/** フォルダの中の JSON をすべて、名前の順に読む */
function readAll(dir: string): unknown[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => JSON.parse(readFileSync(join(dir, name), "utf8")) as unknown);
}

/**
 * apps/fe/content から問題・正解・セットを読み、同梱するファイルの中身を作る。
 * 読んだ JSON は、今の投入と同じ zod のスキーマで形を確かめてから使います。
 *
 * @returns 同梱するファイルの中身
 * @throws 入れられない問題を含むセットがあるとき（planSeed の errors）
 */
export function buildFePool(): FePool {
  const bodies = readAll(join(CONTENT_DIR, "questions", "body")).map((v) => questionBodySchema.parse(v));
  const keys = readAll(join(CONTENT_DIR, "questions", "key")).map((v) => questionKeySchema.parse(v));
  const sets = setsFileSchema.parse(JSON.parse(readFileSync(join(CONTENT_DIR, "sets", "sets.json"), "utf8"))).sets;

  const plan = planSeed(bodies, keys, sets, "production");
  if (plan.errors.length > 0) throw new Error(`同梱できません：\n${plan.errors.join("\n")}`);

  return {
    note: "apps/api/scripts/build-fe-pool.ts が作るファイルです。手で書き換えないでください。正解が入っているので、画面の部品から読み込まないこと。",
    sets: plan.examSets,
    bodies: Object.fromEntries(plan.questions.map((q) => [q.id, q])),
    keys: Object.fromEntries(plan.keys.map((k) => [k.id, k])),
  };
}

/** ファイルに書く文字列（字下げは半角スペース2つ、最後に改行。Git で差分を見やすくするため） */
export function serializeFePool(pool: FePool): string {
  return JSON.stringify(pool, null, 2) + "\n";
}
