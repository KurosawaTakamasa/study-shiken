/*
  sitemap.xml に載せるページ（sitemap-entries.ts）の単体テスト。
  公開のスイッチが true のときはすべての公開ページが、false のときはトップだけが載ることを確かめます。
*/
import { describe, expect, it, vi } from "vitest";

import { WORDS } from "@study-shiken/joho1-core/words";

import { ARTICLES } from "./articles";
import { sitemapEntries } from "./sitemap-entries";
import { topicsWithPage } from "./topic-pages";

// server-only（サーバーの外で読むとエラーにする印のパッケージ）は、テストでは空にする（questions.server.test.ts と同じ）
vi.mock("server-only", () => ({}));

describe("sitemapEntries", () => {
  it("公開の前（false）はトップだけ", () => {
    // トップは最後に / を付けない（2026-12-21 に study-shiken.com/joho1 へ移した。/joho1/ は /joho1 へ転送されるため）
    expect(sitemapEntries(false).map((e) => e.url)).toEqual(["https://study-shiken.com/joho1"]);
  });
  it("公開のあと（true）は、用語・論点・記事を含むすべての公開ページ。記録とオフラインは載せない", () => {
    const urls = sitemapEntries(true).map((e) => e.url);
    expect(urls).toContain("https://study-shiken.com/joho1");
    for (const p of ["/mock", "/practice", "/words", "/words/cards", "/words/quiz", "/topics", "/articles"]) {
      expect(urls).toContain(`https://study-shiken.com/joho1${p}`);
    }
    for (const w of WORDS) expect(urls).toContain(`https://study-shiken.com/joho1/words/${w.slug}`);
    for (const t of topicsWithPage()) expect(urls).toContain(`https://study-shiken.com/joho1/topics/${t.id}`);
    for (const a of ARTICLES) expect(urls).toContain(`https://study-shiken.com/joho1/articles/${a.slug}`);
    expect(urls.some((u) => u.includes("/record") || u.includes("/offline"))).toBe(false);
    expect(new Set(urls).size).toBe(urls.length); // 同じ URL を2回載せない
  });
});
