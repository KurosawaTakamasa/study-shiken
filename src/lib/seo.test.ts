/*
  src/lib/seo.ts の単体テスト。

  publicPage が作る metadata（題名・説明・正規の URL・OGP・Twitter Card）を確かめます。
  Next.js の metadata は浅い合成なので、ページで openGraph・twitter を設定しないと、
  子ページを SNS でシェアしたときにトップページ用の文面（OG_TITLE / TAGLINE）が出てしまいます。
  ここで各ページ固有の title・description・url と共通画像が入ることを確かめます。
*/
import { describe, expect, it } from "vitest";

import { SITE_NAME } from "./brand";
import {
  OG_IMAGE_ALT,
  OG_IMAGE_SIZE,
  publicPage,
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
