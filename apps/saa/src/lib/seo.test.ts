/*
  構造化データ（seo.ts）の単体テスト（2026-12-03）。
  運営者・書き手の @id が入口のサイトと同じ形であること、書き手は名前を出さず肩書きだけであること、
  よくある質問の構造化データが、画面に出す質問（src/lib/faq.ts）と1対1でそろうことを確かめます。
*/
import { AUTHOR_TITLE } from "@study-shiken/cert-ui/site";
import { describe, expect, it } from "vitest";

import { FAQ } from "./faq";
import { AUTHOR, faqJsonLd, ORGANIZATION, ORGANIZATION_JSON_LD, WEBSITE } from "./seo";
import { SITE } from "./site";

describe("構造化データ", () => {
  it("運営者と書き手の @id は、入口のサイトの URL から作る（ほかのサイトと同じ運営者だと伝えるため）", () => {
    expect(ORGANIZATION["@id"]).toBe(`${SITE.portalOrigin}/#organization`);
    expect(AUTHOR["@id"]).toBe(`${SITE.portalOrigin}/about#author`);
    expect(ORGANIZATION_JSON_LD).toMatchObject({ "@context": "https://schema.org", "@type": "Organization" });
  });

  it("書き手は名前を出さず、肩書きだけ", () => {
    expect(AUTHOR.jobTitle).toBe(AUTHOR_TITLE);
    expect(AUTHOR.name).toBe("スタディしけん 運営者");
  });

  it("サイト（WebSite）は、このサイトの URL で、発行者は運営者", () => {
    expect(WEBSITE.url).toBe(`${SITE.siteOrigin}/`);
    expect(WEBSITE.publisher).toBe(ORGANIZATION);
  });

  it("よくある質問の構造化データは、画面の質問と同じ並び・同じ文", () => {
    const data = faqJsonLd(FAQ);
    expect(data["@type"]).toBe("FAQPage");
    expect(data.mainEntity.map((m) => m.name)).toEqual(FAQ.map((f) => f.q));
    expect(data.mainEntity.map((m) => m.acceptedAnswer.text)).toEqual(FAQ.map((f) => f.a));
  });
});
