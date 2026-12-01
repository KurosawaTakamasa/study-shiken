/*
  解説記事の一覧（articles.ts）の単体テスト。
  名前の重なり・説明の長さ・日付の形・分野の番号・記事のファイルがあることと、「関連する記事」の分け方、
  検索結果の短い題名の長さ、記事の本文のリンク切れがないことを確かめます。
*/
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it, vi } from "vitest";

import {
  ARTICLE_DESCRIPTION_MAX_LENGTH,
  ARTICLES,
  articleDateTime,
  articlesForArea,
  formatArticleDate,
  getArticle,
  splitRelatedArticles,
} from "./articles";
import { SEARCH_TITLE_MAX_WIDTH, searchTitle, titleWidth } from "./seo";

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
    // 構造化データ・og の日付は、日本の時刻の時差（+09:00）まで入れる
    expect(articleDateTime("2026-11-29")).toBe("2026-11-29T00:00:00+09:00");
  });

  it("検索結果の短い題名（seoTitle）は「｜スタディしけん」を付けても幅の上限以内で、ほかの記事と重ならない", () => {
    for (const a of ARTICLES) expect(titleWidth(searchTitle(a.seoTitle)), a.slug).toBeLessThanOrEqual(SEARCH_TITLE_MAX_WIDTH);
    expect(new Set(ARTICLES.map((a) => a.seoTitle)).size).toBe(ARTICLES.length);
  });
});

/*
  記事の本文の中のリンク（/topics/<ID>・/words/<slug>・/articles/<slug>）が、本当にあるページを指しているか。
  ページのない論点（用語も練習の回もない論点）へリンクすると、開いた人には「見つかりません」のページが出て、
  検索エンジンにもリンク切れと見られるためです（2026-11-29 の SEO の点検で、/topics/A11 へのリンク切れを見つけた）。
  論点のページがあるかは、回の一覧（content/）を読む topic-pages.ts で決まるので、ここではそれを使って確かめます。
*/
// questions.server.ts は「サーバーでだけ使う」印（server-only）を読み込むので、テストではその印を空にする
// （vi.mock はファイルのいちばん最初に動くので、いちばん外側に書く決まり）
vi.mock("server-only", () => ({}));

describe("記事の本文のリンク切れ", () => {
  it("/topics/・/words/・/articles/ へのリンクは、すべてあるページを指す", async () => {
    const { hasTopicPage } = await import("./topic-pages");
    const { findWord } = await import("@study-shiken/joho1-core/words");
    const dir = path.join(process.cwd(), "src", "app", "articles");
    for (const a of ARTICLES) {
      const src = fs.readFileSync(path.join(dir, a.slug, "page.tsx"), "utf8");
      for (const [, id] of src.matchAll(/href="\/topics\/([^"#?]+)"/g)) expect(hasTopicPage(id), `${a.slug} → /topics/${id}`).toBe(true);
      for (const [, slug] of src.matchAll(/href="\/words\/([^"#?]+)"/g)) {
        if (slug === "cards" || slug === "quiz") continue;
        expect(findWord(slug), `${a.slug} → /words/${slug}`).toBeDefined();
      }
      for (const [, slug] of src.matchAll(/href="\/articles\/([^"#?]+)"/g)) expect(() => getArticle(slug), `${a.slug} → /articles/${slug}`).not.toThrow();
    }
  });
});

describe("回のページの関連する解説記事（articlesForArea）", () => {
  it("模擬試験（分野なし）は、試験の全体の話の記事（分野を持たない記事）だけ", () => {
    const list = articlesForArea(undefined);
    expect(list.map((a) => a.slug)).toEqual(["joho1-overview", "joho1-study-plan"]);
  });

  it("論点の練習は、その分野を扱う記事だけ（分野3 ＝ プログラミング）", () => {
    expect(articlesForArea(3).map((a) => a.slug)).toEqual(["joho1-program-notation"]);
  });

  it("どの分野（1〜4）にも、少なくとも1本の記事がある（回のページの欄が空にならないように）", () => {
    for (const area of [1, 2, 3, 4]) expect(articlesForArea(area).length).toBeGreaterThan(0);
  });
});
