/*
  検索エンジン向けの構造化データ（seo.ts）の単体テスト（AWS-9）。
  トップの構造化データ（WebSite・Organization・FAQPage）が、このサイトの設定と画面の「よくある質問」に合っていることを確かめます。
*/
import { describe, expect, it } from "vitest";

import { FAQ } from "./faq";
import { AUTHOR, faqJsonLd, ORGANIZATION, ORGANIZATION_JSON_LD, WEBSITE } from "./seo";
import { SITE } from "./site";

describe("構造化データ", () => {
  it("WebSite はこのサイトの URL で、発行者はスタディしけん全体の運営者", () => {
    expect(WEBSITE).toMatchObject({ "@type": "WebSite", url: `${SITE.siteOrigin}/`, inLanguage: "ja", publisher: ORGANIZATION });
  });

  it("運営者・書き手の @id は入口のサイトのもの（ほかの試験のサイトと同じ）で、書き手は名前を出さない", () => {
    expect(ORGANIZATION["@id"]).toBe(`${SITE.portalOrigin}/#organization`);
    expect(ORGANIZATION_JSON_LD).toMatchObject({ "@context": "https://schema.org", "@type": "Organization" });
    expect(AUTHOR.name).toBe("スタディしけん 運営者");
  });

  it("FAQPage は、画面のよくある質問（faq.ts）と同じ質問・答えを同じ順で持つ", () => {
    const ld = faqJsonLd(FAQ);
    expect(ld["@type"]).toBe("FAQPage");
    expect(ld.mainEntity.map((q) => q.name)).toEqual(FAQ.map((f) => f.q));
    expect(ld.mainEntity.map((q) => q.acceptedAnswer.text)).toEqual(FAQ.map((f) => f.a));
  });

  it("JSON にしても、</script> で <script> の外に出る文字（<）を含まない形にできる（JsonLd.tsx の置き換えの前提）", () => {
    const text = JSON.stringify(faqJsonLd(FAQ)).replace(/</g, "\\u003c");
    expect(text).not.toContain("<");
  });
});
