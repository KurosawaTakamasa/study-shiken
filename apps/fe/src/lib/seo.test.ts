/*
  src/lib/seo.ts の単体テスト。

  publicPage が作る metadata（題名・説明・正規の URL・OGP・Twitter Card）を確かめます。
  Next.js の metadata は浅い合成なので、ページで openGraph・twitter を設定しないと、
  子ページを SNS でシェアしたときにトップページ用の文面（OG_TITLE / TAGLINE）が出てしまいます。
  ここで各ページ固有の title・description・url と共通画像が入ることを確かめます。

  2026-11-29（SEO の点検）から、題名の後ろに付けるサイトの名前の決まり（seoTitle）、
  説明を 120 字に収める関数（clampDescription）、検索に出さないページの metadata（privatePage）も確かめます。
*/
import { describe, expect, it } from "vitest";

import { SITE_NAME } from "./brand";
import {
  clampDescription,
  NOINDEX,
  NOINDEX_FOLLOW,
  OG_IMAGE_ALT,
  OG_IMAGE_SIZE,
  privatePage,
  publicPage,
  SEO_DESCRIPTION_MAX_LENGTH,
  seoTitle,
  SITE_OG_IMAGE_PATH,
  SITE_TWITTER_IMAGE_PATH,
} from "./seo";

describe("publicPage", () => {
  it("題名・説明・正規の URL に加えて、ページ固有の openGraph と twitter を返す", () => {
    const meta = publicPage(
      "/mock",
      "科目B 模擬試験（20問・100分）",
      "無料の模擬試験の一覧です。",
    );

    expect(meta.title).toBe("科目B 模擬試験（20問・100分）");
    expect(meta.description).toBe("無料の模擬試験の一覧です。");
    expect(meta.alternates).toEqual({ canonical: "/mock" });

    expect(meta.openGraph).toEqual({
      type: "website",
      siteName: SITE_NAME,
      locale: "ja_JP",
      url: "/mock",
      title: "科目B 模擬試験（20問・100分）",
      description: "無料の模擬試験の一覧です。",
      images: [
        { url: SITE_OG_IMAGE_PATH, ...OG_IMAGE_SIZE, alt: OG_IMAGE_ALT },
      ],
    });

    expect(meta.twitter).toEqual({
      card: "summary_large_image",
      title: "科目B 模擬試験（20問・100分）",
      description: "無料の模擬試験の一覧です。",
      images: [
        { url: SITE_TWITTER_IMAGE_PATH, ...OG_IMAGE_SIZE, alt: OG_IMAGE_ALT },
      ],
    });
  });
});

describe("seoTitle", () => {
  it("題名に「基本情報」がないときは、そのまま返す（layout.tsx の template で「｜基本情報技術者試験｜スタディしけん」が付く）", () => {
    expect(seoTitle("科目B 模擬試験（20問・100分）")).toBe("科目B 模擬試験（20問・100分）");
  });

  it("題名に「基本情報」があるときは、言葉のくり返しを外して「｜スタディしけん」だけを付ける", () => {
    expect(seoTitle("基本情報 科目Bとは？")).toEqual({ absolute: `基本情報 科目Bとは？｜${SITE_NAME}` });
  });

  it("publicPage も同じ決まりで題名を作る", () => {
    expect(publicPage("/x", "基本情報の練習", "説明").title).toEqual({ absolute: `基本情報の練習｜${SITE_NAME}` });
  });
});

describe("clampDescription", () => {
  it("120 字以内の文は、そのまま返す", () => {
    const text = "あ".repeat(SEO_DESCRIPTION_MAX_LENGTH);
    expect(clampDescription(text)).toBe(text);
  });

  it("長い文は、後ろを「…」にして 120 字に収める", () => {
    const result = clampDescription("あ".repeat(200));
    expect(result).toHaveLength(SEO_DESCRIPTION_MAX_LENGTH);
    expect(result.endsWith("…")).toBe(true);
  });

  it("字数を指定できる", () => {
    expect(clampDescription("あいうえお", 3)).toBe("あい…");
  });
});

describe("privatePage", () => {
  it("題名・説明と、検索に出さない設定（既定は NOINDEX）を返し、正規の URL は付けない", () => {
    const meta = privatePage("ログイン", "ログインの画面です。");
    expect(meta).toEqual({ title: "ログイン", description: "ログインの画面です。", robots: NOINDEX });
    expect(meta.alternates).toBeUndefined();
  });

  it("NOINDEX_FOLLOW も渡せる", () => {
    expect(privatePage("a", "b", NOINDEX_FOLLOW).robots).toEqual(NOINDEX_FOLLOW);
  });
});
