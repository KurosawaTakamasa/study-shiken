/*
  回のファイル（content/sets/sets.json と、Lambda に同梱する apps/fe/amplify/functions/_lib/aif-pool.json）が、
  今の問題から作り直したものと同じかを確かめるテスト（MX-7 後半）。
  問題を直したのに npm run content:build-sets を忘れると、画面（sets.json）と Lambda（aif-pool.json）で
  問題文や正解が食い違うので、ふだんの単体テスト（npm run test）で気づけるようにします。
  あわせて、同梱のファイルに出してよい問題（reviewed・published）だけが入っていることも確かめます（CLAUDE.md のルール6）。
*/
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { buildFiles, POOL_FILE, SETS_FILE } from "./build-sets";

describe("回のファイル", () => {
  const built = buildFiles();

  it("回の組に問題がない", () => {
    expect(built.errors).toEqual([]);
  });

  it("sets.json と aif-pool.json は最新（作り直し忘れがない）", () => {
    expect(fs.readFileSync(SETS_FILE, "utf8")).toBe(built.setsJson);
    expect(fs.readFileSync(POOL_FILE, "utf8")).toBe(built.poolJson);
  });

  it("同梱のファイルの問題は、すべて reviewed か published", () => {
    const pool = JSON.parse(fs.readFileSync(POOL_FILE, "utf8")) as { questions: Record<string, unknown> };
    for (const id of Object.keys(pool.questions)) {
      const body = JSON.parse(fs.readFileSync(path.join("content", "questions", "body", `${id}.json`), "utf8"));
      expect(["reviewed", "published"]).toContain(body.status);
    }
  });
});
