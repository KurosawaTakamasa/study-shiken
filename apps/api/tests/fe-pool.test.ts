/*
  基本情報の問題を同梱したファイル（src/content/fe-pool.json）の確かめ（CF-4）。
  - 今の問題（apps/fe/content）から作り直したものと、まったく同じか（問題を直したのに、作り直し忘れていないか）
  - 本番に出してよい問題（reviewed・published）だけが入っているか（CLAUDE.md ルール6）
  - どのセットの問題も、本文と正解がそろっているか
  食い違っていたら `cd apps/api && npm run content:build-fe-pool` で作り直します。
*/

import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { buildFePool, FE_POOL_FILE, serializeFePool, type FePool } from "../scripts/lib/fe-pool";

const onDisk = readFileSync(FE_POOL_FILE, "utf8");
const pool = JSON.parse(onDisk) as FePool;

describe("基本情報の問題の同梱ファイル", () => {
  it("今の問題から作り直したものと同じ（違えば npm run content:build-fe-pool）", () => {
    expect(onDisk === serializeFePool(buildFePool())).toBe(true);
  });

  it("reviewed・published の問題だけが入っている", () => {
    const bad = Object.values(pool.bodies).filter((b) => b.status !== "reviewed" && b.status !== "published");
    expect(bad.map((b) => b.id)).toEqual([]);
  });

  it("どのセットの問題も、本文と正解がそろっている", () => {
    for (const set of pool.sets) {
      for (const id of set.questionIds) {
        expect(pool.bodies[id]?.id, `${set.id} の ${id}`).toBe(id);
        expect(pool.keys[id]?.id, `${set.id} の ${id}`).toBe(id);
      }
    }
  });

  it("本文に正解（answer）が混ざっていない", () => {
    for (const body of Object.values(pool.bodies)) expect(body).not.toHaveProperty("answer");
  });
});
