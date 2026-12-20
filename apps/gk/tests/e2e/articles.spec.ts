/*
  ================================================================
  解説記事と SEO の通し確認（G検定。GK-5〈2026-12-13〉で足した）
  ================================================================
    1. 記事の一覧（/articles）に6本が並び、それぞれの記事が開ける
    2. どの記事にも、題名（h1）・非公式の表示（開発者の決定 Q2）・目次・出典（確認日つき）・この記事を書いた人がある
    3. 記事の <title> は「…｜スタディしけん」、正規の URL（canonical）は本番の住所、SNS のカードは og:type が article
    4. 検索に載せるかの印と構造化データは、site.ts の indexable（exam.ts の INDEXABLE）どおり
       公開の前：noindex が付き、構造化データ（application/ld+json）は出ない。公開のあと：noindex は付かず、Article の構造化データが出る
    5. sitemap.xml に記事の一覧と全記事が載る（robots.txt が知らせるかは guest.spec.ts で確かめる）
    6. スマホの幅（375px）で、記事のページが横にはみ出さない
  ゲストの画面だけを使うので、ログインは要らない。
*/
import { expect, test, type Page } from "@playwright/test";

import { ARTICLE_SLUGS, INDEXABLE, SITE_HOST, UNOFFICIAL_NOTE } from "./exam";

/**
 * ページが横にはみ出していないか（mobile.spec.ts と同じ確かめ方）。
 *
 * @param page ブラウザのページ
 */
async function expectNoHorizontalScroll(page: Page) {
  const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(scroll).toBeLessThanOrEqual(client);
}

test("記事の一覧に6本が並び、それぞれの記事へ進める", async ({ page }) => {
  await page.goto("/gkentei/articles");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("解説記事");
  const items = page.getByTestId("article-list").getByRole("listitem");
  await expect(items).toHaveCount(ARTICLE_SLUGS.length);
  // 一覧の説明（本文 main の中）にも非公式の表示がある（フッターにも同じ文があるので、main で絞る）
  await expect(page.getByRole("main")).toContainText(UNOFFICIAL_NOTE);
  // 1本目をクリックすると、その記事へ移る
  await items.first().getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`/articles/${ARTICLE_SLUGS[0]}$`));
});

for (const slug of ARTICLE_SLUGS) {
  test(`記事 ${slug}：題名・非公式の表示・目次・出典があり、metadata と検索の印が設定どおり`, async ({ page }) => {
    const res = await page.goto(`/gkentei/articles/${slug}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).not.toBeEmpty();
    await expect(page.getByTestId("article-unofficial")).toHaveText(UNOFFICIAL_NOTE);
    await expect(page.getByRole("navigation", { name: "目次" })).toBeVisible();
    // 出典の欄：確認日と、一次資料へのリンクが1つ以上
    const sources = page.locator('section[aria-labelledby="article-sources"]');
    await expect(sources).toContainText("確認日：2026年12月13日");
    expect(await sources.getByRole("link").count()).toBeGreaterThan(0);
    await expect(page.locator('section[aria-labelledby="article-author"]')).toBeVisible();

    // metadata：題名・正規の URL・SNS のカード
    await expect(page).toHaveTitle(/｜スタディしけん$/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://${SITE_HOST}/articles/${slug}`);
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");

    // 検索に載せるかの印と構造化データ
    const jsonLd = page.locator('script[type="application/ld+json"]');
    if (INDEXABLE) {
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
      const texts = await jsonLd.allTextContents();
      expect(texts.some((t) => JSON.parse(t)["@type"] === "Article")).toBe(true);
      expect(texts.some((t) => JSON.parse(t)["@type"] === "BreadcrumbList")).toBe(true);
    } else {
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(jsonLd).toHaveCount(0);
    }
  });
}

test("sitemap.xml に記事の一覧と全記事が載る", async ({ request }) => {
  const sitemap = await (await request.get("/gkentei/sitemap.xml")).text();
  expect(sitemap).toContain(`https://${SITE_HOST}/articles</loc>`);
  for (const slug of ARTICLE_SLUGS) expect(sitemap).toContain(`https://${SITE_HOST}/articles/${slug}</loc>`);
});

test("トップの構造化データは、公開の前は出ず、公開のあとは WebSite・FAQPage が出る", async ({ page }) => {
  await page.goto("/gkentei");
  const jsonLd = page.locator('script[type="application/ld+json"]');
  if (INDEXABLE) {
    const types = (await jsonLd.allTextContents()).map((t) => JSON.parse(t)["@type"]);
    expect(types).toEqual(expect.arrayContaining(["WebSite", "Organization", "FAQPage"]));
  } else {
    await expect(jsonLd).toHaveCount(0);
  }
});

test.describe("スマホの幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("記事のページが横にはみ出さない", async ({ page }) => {
    for (const slug of ARTICLE_SLUGS) {
      await page.goto(`/gkentei/articles/${slug}`);
      await expectNoHorizontalScroll(page);
    }
  });
});
