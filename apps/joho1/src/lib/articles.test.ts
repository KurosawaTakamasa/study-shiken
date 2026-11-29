/*
  解説記事の一覧（articles.ts）の単体テスト。
  名前の重なり・説明の長さ・日付の形・分野の番号・記事のファイルがあることと、「関連する記事」の分け方を確かめます。
*/
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { ARTICLE_DESCRIPTION_MAX_LENGTH, ARTICLES, formatArticleDate, getArticle, splitRelatedArticles } from "./articles";

describe("解説記事の一覧（ARTICLES）", () => {
  it("名前は重ならず、英小文字とハイフンだけ", () => {
    expect(new Set(ARTICLES.map((a) => a.slug)).size).toBe(ARTICLES.length);
    for (const a of ARTICLES) expect(a.slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("題名は重ならない（検索結果で区別がつくように）", () => {
    expect(new Set(ARTICLES.map((a) => a.title)).size).toBe(ARTICLES.length);
  });

  it("説明は 120 文字以内、日付は YYYY-MM-DD で、更新日は公開日より前でない", () => {
    for (const a of ARTICLES) {
      expect(a.description.length).toBeLessThanOrEqual(ARTICLE_DESCRIPTION_MAX_LENGTH);
      expect(a.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(a.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(a.updated >= a.published).toBe(true);
    }
  });

  it("分野の番号は、学習指導要領の『情報Ⅰ』の 1〜4 だけ", () => {
    for (const a of ARTICLES) {
      for (const area of a.relatedAreas ?? []) expect([1, 2, 3, 4]).toContain(area);
    }
  });

  it("どの記事にも、記事のファイル（src/app/articles/<名前>/page.tsx）がある", () => {
    for (const a of ARTICLES) {
      expect(fs.existsSync(path.join(process.cwd(), "src", "app", "articles", a.slug, "page.tsx"))).toBe(true);
    }
  });

  it("一覧にない名前を探すとエラーになる（足し忘れにビルドで気づけるように）", () => {
    expect(() => getArticle("no-such-article")).toThrow();
  });

  it("関連する記事とほかの記事に、今の記事は入らず、合わせると残りの全部になる", () => {
    for (const a of ARTICLES) {
      const { related, others } = splitRelatedArticles(a.slug);
      const all = [...related, ...others].map((x) => x.slug);
      expect(all).not.toContain(a.slug);
      expect(all.length).toBe(ARTICLES.length - 1);
    }
  });

  it("試験の全体の記事（分野なし）どうしは、たがいに関連する記事になる", () => {
    const { related } = splitRelatedArticles("joho1-overview");
    expect(related.map((a) => a.slug)).toContain("joho1-study-plan");
  });

  it("日付の書き方", () => {
    expect(formatArticleDate("2026-11-29")).toBe("2026年11月29日");
  });
});
