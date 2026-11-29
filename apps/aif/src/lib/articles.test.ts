/*
  解説記事の一覧（articles.ts）の単体テスト。
  名前の重なり・説明の長さ・日付の形・記事のファイルがあることと、「関連する記事」の分け方を確かめます。
*/
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { ARTICLE_DESCRIPTION_MAX_LENGTH, ARTICLES, articlesForSet, formatArticleDate, splitRelatedArticles } from "./articles";
import { SEARCH_TITLE_MAX_WIDTH, searchTitle, titleWidth } from "./seo";

describe("解説記事の一覧（ARTICLES）", () => {
  it("名前は重ならず、英小文字とハイフンだけ", () => {
    expect(new Set(ARTICLES.map((a) => a.slug)).size).toBe(ARTICLES.length);
    for (const a of ARTICLES) expect(a.slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("説明は 120 文字以内、日付は YYYY-MM-DD で、更新日は公開日より前でない", () => {
    for (const a of ARTICLES) {
      expect(a.description.length).toBeLessThanOrEqual(ARTICLE_DESCRIPTION_MAX_LENGTH);
      expect(a.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(a.updated >= a.published).toBe(true);
    }
  });

  it("どの記事にも、記事のファイル（src/app/articles/<名前>/page.tsx）がある", () => {
    for (const a of ARTICLES) {
      expect(fs.existsSync(path.join(process.cwd(), "src", "app", "articles", a.slug, "page.tsx"))).toBe(true);
    }
  });

  it("関連する記事とほかの記事に、今の記事は入らず、合わせると残りの全部になる", () => {
    for (const a of ARTICLES) {
      const { related, others } = splitRelatedArticles(a.slug);
      const all = [...related, ...others].map((x) => x.slug);
      expect(all).not.toContain(a.slug);
      expect(all.length).toBe(ARTICLES.length - 1);
    }
  });

  it("検索結果の題名（seoTitle｜スタディしけん）は幅の上限に収まり、記事どうしで重ならない（2026-11-29）", () => {
    for (const a of ARTICLES) expect(titleWidth(searchTitle(a.seoTitle)), a.slug).toBeLessThanOrEqual(SEARCH_TITLE_MAX_WIDTH);
    expect(new Set(ARTICLES.map((a) => a.seoTitle)).size).toBe(ARTICLES.length);
  });

  it("回のページの関連する記事：分野の練習はその分野の記事、模擬試験は試験の全体の話の記事", () => {
    for (const d of [1, 2, 3, 4, 5]) {
      const list = articlesForSet(d);
      expect(list.length, `分野${d}`).toBeGreaterThan(0);
      for (const a of list) expect(a.relatedDomains).toContain(d);
    }
    const mock = articlesForSet(undefined).map((a) => a.slug);
    expect(mock).toContain("aif-overview");
    for (const slug of mock) expect(ARTICLES.find((a) => a.slug === slug)?.relatedDomains ?? []).toEqual([]);
  });

  it("日付の書き方", () => {
    expect(formatArticleDate("2026-11-29")).toBe("2026年11月29日");
  });
});
