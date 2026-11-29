/*
  sitemap.xml（sitemap.ts）の単体テスト。
  公開の前（INDEXABLE が false）は空であることと、載せるページ（用語・章・記事）がそろっていることを確かめます。
*/
import { FIELDS } from "@study-shiken/bio-core/fields";
import { TERMS } from "@study-shiken/bio-core/terms";
import { describe, expect, it, vi } from "vitest";

// questions.server.ts の先頭の import "server-only" は、テスト（Node.js）では読めないので、空のものに置き換える
vi.mock("server-only", () => ({}));

import { ARTICLES } from "@/lib/articles";
import { INDEXABLE, SITE_ORIGIN } from "@/lib/brand";

import sitemap, { sitemapEntries } from "./sitemap";

describe("sitemap.xml", () => {
  it("公開の前（INDEXABLE が false）は空", () => {
    if (!INDEXABLE) expect(sitemap()).toEqual([]);
    else expect(sitemap().length).toBeGreaterThan(0);
  });

  it("用語・章・記事のページがすべて入り、URL が重ならない", () => {
    const urls = sitemapEntries().map((e) => e.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const t of TERMS) expect(urls).toContain(`${SITE_ORIGIN}/words/${t.slug}`);
    for (const f of FIELDS) expect(urls).toContain(`${SITE_ORIGIN}/words/chapter/${f.id}`);
    for (const a of ARTICLES) expect(urls).toContain(`${SITE_ORIGIN}/articles/${a.slug}`);
    expect(urls).not.toContain(`${SITE_ORIGIN}/words/cards`);
    expect(urls).not.toContain(`${SITE_ORIGIN}/history`);
  });

  it("用語の slug は、/words の下のほかのページ（cards・quiz・chapter）と重ならない", () => {
    for (const t of TERMS) expect(["cards", "quiz", "chapter"]).not.toContain(t.slug);
  });
});
