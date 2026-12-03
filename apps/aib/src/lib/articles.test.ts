/*
  解説記事の一覧（articles.ts）の単体テスト（AWS-9。AWS AI のアプリの articles.test.ts と同じ考え方）。
  名前の重なり・説明の長さ・日付の形・記事のファイルがあること・検索結果の題名の幅と、「関連する記事」の分け方を確かめます。
*/
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { ARTICLE_DESCRIPTION_MAX_LENGTH, ARTICLES, articleMetadata, formatArticleDate, splitRelatedArticles } from "./articles";
import { SEARCH_TITLE_MAX_WIDTH, searchTitle, titleWidth } from "./seo";

describe("解説記事の一覧（ARTICLES）", () => {
  it("名前は重ならず、英小文字・数字とハイフンだけ", () => {
    expect(new Set(ARTICLES.map((a) => a.slug)).size).toBe(ARTICLES.length);
    for (const a of ARTICLES) expect(a.slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("題名・説明は記事どうしで重ならない", () => {
    expect(new Set(ARTICLES.map((a) => a.title)).size).toBe(ARTICLES.length);
    expect(new Set(ARTICLES.map((a) => a.description)).size).toBe(ARTICLES.length);
  });

  it("説明は 120 文字以内、日付は YYYY-MM-DD で、更新日は公開日より前でない", () => {
    for (const a of ARTICLES) {
      expect(a.description.length, a.slug).toBeLessThanOrEqual(ARTICLE_DESCRIPTION_MAX_LENGTH);
      expect(a.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(a.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(a.updated >= a.published).toBe(true);
    }
  });

  it("分野（relatedDomains）は 1〜4 だけ", () => {
    for (const a of ARTICLES) for (const d of a.relatedDomains ?? []) expect([1, 2, 3, 4]).toContain(d);
  });

  it("どの記事にも、記事のファイル（src/app/articles/<名前>/page.tsx）がある", () => {
    for (const a of ARTICLES) {
      expect(fs.existsSync(path.join(process.cwd(), "src", "app", "articles", a.slug, "page.tsx")), a.slug).toBe(true);
    }
  });

  it("記事のフォルダはすべて ARTICLES に載っている（一覧・sitemap.xml への足し忘れを防ぐ）", () => {
    const dir = path.join(process.cwd(), "src", "app", "articles");
    const folders = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    expect(folders.sort()).toEqual(ARTICLES.map((a) => a.slug).sort());
  });

  it("検索結果の題名（seoTitle｜スタディしけん）は幅の上限に収まり、記事どうしで重ならない", () => {
    for (const a of ARTICLES) expect(titleWidth(searchTitle(a.seoTitle)), a.slug).toBeLessThanOrEqual(SEARCH_TITLE_MAX_WIDTH);
    expect(new Set(ARTICLES.map((a) => a.seoTitle)).size).toBe(ARTICLES.length);
  });

  it("関連する記事とほかの記事に、今の記事は入らず、合わせると残りの全部になる", () => {
    for (const a of ARTICLES) {
      const { related, others } = splitRelatedArticles(a.slug);
      const all = [...related, ...others].map((x) => x.slug);
      expect(all).not.toContain(a.slug);
      expect(all.length).toBe(ARTICLES.length - 1);
    }
  });

  it("記事の metadata：題名は seoTitle｜スタディしけん、SNS のカードは長い題名で og:type が article", () => {
    const a = ARTICLES[0];
    const meta = articleMetadata(a.slug);
    expect(meta.title).toEqual({ absolute: searchTitle(a.seoTitle) });
    expect(meta.alternates?.canonical).toBe(`/articles/${a.slug}`);
    expect(meta.openGraph).toMatchObject({ type: "article", title: a.title, url: `/articles/${a.slug}`, publishedTime: a.published });
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", title: a.title });
  });

  it("日付の書き方", () => {
    expect(formatArticleDate("2026-12-03")).toBe("2026年12月3日");
  });
});
