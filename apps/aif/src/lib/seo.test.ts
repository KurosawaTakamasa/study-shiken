/*
  検索エンジン向けの部品（seo.ts）の単体テスト（2026-11-29 の SEO の点検で足した）。
  題名の幅の数え方と、pageMetadata が「題名・説明・正規の URL・SNS のカード」をそろえて作ることを確かめます。
*/
import { describe, expect, it } from "vitest";

import { pageMetadata, SEARCH_TITLE_MAX_WIDTH, searchTitle, titleWidth } from "./seo";

describe("titleWidth（全角1・半角0.5）", () => {
  it("全角と半角を数え分ける", () => {
    expect(titleWidth("模擬試験")).toBe(4);
    expect(titleWidth("AIF-C01")).toBe(3.5);
    expect(titleWidth("AIF-C01 の合格点")).toBe(8);
  });
});

describe("pageMetadata", () => {
  const meta = pageMetadata({ title: "AWS AI プラクティショナー模擬試験", description: "説明", path: "/mock" });

  it("題名は「ページの題名｜スタディしけん」で、layout.tsx の template を使わない（absolute）", () => {
    expect(meta.title).toEqual({ absolute: "AWS AI プラクティショナー模擬試験｜スタディしけん" });
  });

  it("正規の URL・og:url はパス（頭のドメインは layout.tsx の metadataBase）", () => {
    expect(meta.alternates?.canonical).toBe("/mock");
    expect(meta.openGraph).toMatchObject({ url: "/mock", type: "website", title: searchTitle("AWS AI プラクティショナー模擬試験") });
  });

  it("SNS のカードの題名を別にできる（記事は長い題名）・記事は og:type が article", () => {
    const a = pageMetadata({ title: "短い", socialTitle: "長い題名", description: "説明", path: "/articles/x", type: "article", published: "2026-11-29", modified: "2026-11-29" });
    expect(a.openGraph).toMatchObject({ type: "article", title: "長い題名", publishedTime: "2026-11-29" });
    expect(a.twitter).toMatchObject({ card: "summary_large_image", title: "長い題名" });
  });

  it("サイトの名前だけで、上限の幅の半分も使わない（ページの題名が入る場所を残す）", () => {
    expect(titleWidth(searchTitle(""))).toBeLessThan(SEARCH_TITLE_MAX_WIDTH / 2);
  });
});
