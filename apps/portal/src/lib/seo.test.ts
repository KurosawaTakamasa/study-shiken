/*
  検索エンジン向けの設定（src/lib/seo.ts）と sitemap.xml（src/app/sitemap.ts）の単体テスト（2026-11-29 の SEO の点検で足した）。
  確かめること：
    1. 題名・説明の長さ（題名は全角で約30字、説明は約120字まで。長いと検索結果で後ろが「…」で切れるため）
    2. 公開ページの metadata には正規の URL・SNS のカードがあり、人ごとのページは検索に出さない（noindex）
    3. パンくずの構造化データの URL は、本番のドメインから始まる
    4. sitemap.xml の URL は本番のドメインで、重ならない
  画面を開いて確かめる点検（全ページの title・description・canonical と sitemap の突き合わせ）は、E2E の tests/e2e/seo.spec.ts。
*/
import { describe, expect, it } from "vitest";

import sitemap from "../app/sitemap";
import { SITE_ORIGIN, TAGLINE } from "./brand";
import { breadcrumbJsonLd, HOME_TITLE, privatePage, publicPage } from "./seo";

describe("題名と説明の長さ", () => {
  it("トップの題名は30字以内、説明（TAGLINE）は120字以内", () => {
    expect(HOME_TITLE.length).toBeLessThanOrEqual(30);
    expect(TAGLINE.length).toBeLessThanOrEqual(120);
  });
});

describe("publicPage と privatePage", () => {
  it("公開ページは、正規の URL と SNS のカード（題名・説明・URL）を持つ", () => {
    const m = publicPage("/about", "運営者について", "説明");
    expect(m.alternates?.canonical).toBe("/about");
    expect(m.openGraph).toMatchObject({ url: "/about", title: "運営者について｜スタディしけん", description: "説明" });
    expect(m.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("トップ（題名が null）の SNS のカードの題名は、タブの題名と同じ HOME_TITLE", () => {
    expect(publicPage("/", null, "説明").openGraph?.title).toBe(HOME_TITLE);
  });

  it("人ごとのページは noindex で、正規の URL を持たない", () => {
    const m = privatePage("マイページ", "説明");
    expect(m.robots).toEqual({ index: false, follow: false });
    expect(m.alternates).toBeUndefined();
    expect(m.description).toBe("説明");
  });
});

describe("パンくずの構造化データ", () => {
  it("1 から数え、URL は本番のドメインから始まる", () => {
    const data = breadcrumbJsonLd([
      { name: "トップ", href: "/" },
      { name: "利用規約", href: "/legal/terms" },
    ]);
    expect(data["@type"]).toBe("BreadcrumbList");
    expect(data.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "トップ", item: `${SITE_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: "利用規約", item: `${SITE_ORIGIN}/legal/terms` },
    ]);
  });
});

describe("sitemap.xml", () => {
  it("URL は本番のドメインで重ならず、人ごとのページを含まない", () => {
    const urls = sitemap().map((e) => e.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const u of urls) expect(u.startsWith(`${SITE_ORIGIN}/`)).toBe(true);
    for (const p of ["/login", "/mypage", "/mypage/account", "/offline"]) expect(urls).not.toContain(`${SITE_ORIGIN}${p}`);
  });

  it("最後に変えた日は YYYY-MM-DD の形", () => {
    for (const e of sitemap()) expect(String(e.lastModified)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
