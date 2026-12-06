/*
  トップの本文のデータ（src/lib/home-content.ts）の単体テスト（2026-12-06 G-3）。
  「まず読む3本」（featured）の数と、比べる表を出す分野が正しいことを確かめます。
  データを足したときの書き忘れ・付けすぎを、画面を開く前に見つけるためです。
*/
import { describe, expect, it } from "vitest";

import { EXAMS, groupExamsByCategory } from "./exams";
import { ARTICLE_LINKS, articleShelf, COMPARES, comparesOf } from "./home-content";

describe("まず読む記事（featured）", () => {
  it("どの試験も、featured は1本以上3本まで（トップが長くなりすぎないように）", () => {
    for (const { examId, items } of ARTICLE_LINKS) {
      const n = items.filter((a) => a.featured).length;
      expect(n, examId).toBeGreaterThanOrEqual(1);
      expect(n, examId).toBeLessThanOrEqual(3);
    }
  });

  it("記事が3本以上ある試験は、ちょうど3本を選んでいる", () => {
    for (const { examId, items } of ARTICLE_LINKS) {
      if (items.length >= 3) expect(articleShelf(examId).featured, examId).toHaveLength(3);
    }
  });

  it("1本めは入門の記事（〜とは）", () => {
    for (const { examId } of ARTICLE_LINKS) {
      expect(articleShelf(examId).featured[0].title, examId).toMatch(/とは/);
    }
  });

  it("まず読む記事と残りを合わせると、全部の記事になる（どの記事も消えない）", () => {
    for (const { examId, items } of ARTICLE_LINKS) {
      const s = articleShelf(examId);
      expect(s.total).toBe(items.length);
      expect([...s.featured, ...s.rest].map((a) => a.slug).sort()).toEqual(items.map((a) => a.slug).sort());
    }
  });

  it("記事のない試験は、空", () => {
    expect(articleShelf("no-such-exam")).toEqual({ featured: [], rest: [], total: 0 });
  });

  it("記事の examId は、どれも公開中の試験", () => {
    const ids = EXAMS.map((e) => e.id);
    for (const { examId } of ARTICLE_LINKS) expect(ids).toContain(examId);
  });
});

describe("比べる表の分野（category）", () => {
  it("どの表も、トップに出る分野のどれかの中に出る（出し忘れがない）", () => {
    const shown = groupExamsByCategory().map((g) => g.category.id);
    for (const t of COMPARES) expect(shown, t.title).toContain(t.category);
    expect(shown.flatMap((id) => comparesOf(id))).toHaveLength(COMPARES.length);
  });

  it("基本情報と AWS AI の表は情報処理技術者試験（上にある方の分野）、AWS 認定の表は AWS 認定の中", () => {
    expect(comparesOf("ipa").map((t) => t.title)).toEqual(["基本情報と AWS AI の比べ方"]);
    expect(comparesOf("cloud-ai").map((t) => t.title)).toEqual(["AWS 認定の4つの比べ方"]);
    expect(comparesOf("kyotsu")).toEqual([]);
  });
});
