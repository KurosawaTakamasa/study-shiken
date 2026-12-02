/*
  問題と回のファイル（content/）と、公開のスイッチ（src/lib/brand.ts の SITE_PUBLIC）の決まりの単体テスト。

  1. 公開したら（SITE_PUBLIC が true）、見本の回（確認の済んでいない問題で組んだ回）が残っていてはいけない
     （CLAUDE.md の「絶対に守るルール」6：本番に出してよいのは reviewed・published の問題だけ）
  2. どの回も、問題のファイルがそろっている
  3. sets.json・pool.json は、今の問題から組んだものと同じ（npm run content:build-sets のし忘れに気づくため）
*/
import { describe, expect, it, vi } from "vitest";

import { setQuestionIds } from "@study-shiken/joho1-core/sets";
import { PUBLISHABLE } from "@study-shiken/joho1-core/types";

import { buildFiles } from "../../scripts/build-sets";

vi.mock("server-only", () => ({}));

const { SITE_PUBLIC } = await import("./brand");
const { loadBody, loadSets } = await import("./questions.server");

describe("回と公開のスイッチ", () => {
  it("公開したら、見本の回も、確認の済んでいない問題も、回に入っていない", () => {
    if (!SITE_PUBLIC) return; // 公開の前は、見本の回があってよい
    const all = loadSets(true);
    expect(all.filter((s) => s.draft).map((s) => s.id)).toEqual([]);
    for (const s of all) for (const id of setQuestionIds(s)) expect(PUBLISHABLE).toContain(loadBody(id).status);
  });

  it("公開の前でも、画面に出す回の一覧から見本の回を外せる（公開のときの動き）", () => {
    expect(loadSets(false).every((s) => !s.draft)).toBe(true);
  });

  it("どの回も、問題のファイルがそろっている", () => {
    for (const s of loadSets(true)) for (const id of setQuestionIds(s)) expect(() => loadBody(id)).not.toThrow();
  });

  it("sets.json・pool.json は、今の問題から組んだものと同じ", () => {
    const r = buildFiles();
    expect(r.errors).toEqual([]);
    expect(r.upToDate).toBe(true);
  });
});
