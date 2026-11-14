/*
  ================================================================
  解説記事（/articles）の確認
  ================================================================
  検索から来た人が記事を読み、このサイトの模擬試験へ進めることを確かめます。
    1. 記事の一覧に記事が並び、題名を押すと記事のページが開く
    2. 記事のページに、題名（h1）・目次・出典があり、検索エンジン向けの設定
       （正規の URL と、構造化データの Article・BreadcrumbList）が入っている
    3. 記事の中の案内のボタンから、無料の模擬試験 第1回の開始画面へ進める
    4. sitemap.xml に記事の URL が載っている
    5. トップページとフッターから、記事へ行ける

  ゲストのままで確かめられるので、テスト用の利用者は使いません。
*/
import { expect, test } from "@playwright/test";

import { ARTICLES } from "../../src/lib/articles";

test("記事の一覧から記事を開き、案内のボタンで無料の模擬試験の開始画面へ進める", async ({ page }) => {
  await page.goto("/articles");
  await expect(page.getByRole("heading", { level: 1, name: "科目Bの解説記事" })).toBeVisible();

  // 一覧には、src/lib/articles.ts の記事がすべて並ぶ
  for (const a of ARTICLES) {
    await expect(page.getByRole("main").getByRole("link", { name: a.title })).toBeVisible();
  }

  const first = ARTICLES[0];
  await page.getByRole("main").getByRole("link", { name: first.title }).click();
  await expect(page).toHaveURL(`/articles/${first.slug}`);
  await expect(page.getByRole("heading", { level: 1, name: first.title })).toBeVisible();

  await page.getByRole("link", { name: "無料の模擬試験 第1回を解く" }).click();
  await expect(page).toHaveURL("/sets/mock-01");
});

for (const a of ARTICLES) {
  test(`記事 ${a.slug}：目次・出典・正規の URL・構造化データがある`, async ({ page }) => {
    await page.goto(`/articles/${a.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: a.title })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "目次" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "出典" })).toBeVisible();

    // 目次のリンクは、どれもページの中にある章（その id の要素）を指している
    const tocLinks = page.getByRole("navigation", { name: "目次" }).getByRole("link");
    const hrefs = await tocLinks.evaluateAll((links) => links.map((l) => l.getAttribute("href") ?? ""));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      await expect(page.locator(href)).toHaveCount(1);
    }

    // 正規の URL（canonical）は、この記事の URL（ドメインは本番のもの）
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/articles/${a.slug}$`));

    // 構造化データ（JSON-LD）に、Article と BreadcrumbList が1つずつある
    const types = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) => scripts.map((s) => JSON.parse(s.textContent ?? "{}")["@type"]));
    expect(types.filter((t) => t === "Article")).toHaveLength(1);
    expect(types.filter((t) => t === "BreadcrumbList")).toHaveLength(1);

    // 検索に出すページなので、noindex は付いていない
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  });
}

test("sitemap.xml に、記事の一覧と各記事の URL が載っている", async ({ request }) => {
  const res = await request.get("/sitemap.xml");
  expect(res.ok()).toBe(true);
  const xml = await res.text();
  expect(xml).toContain("/articles</loc>");
  for (const a of ARTICLES) {
    expect(xml).toContain(`/articles/${a.slug}</loc>`);
  }
});

test("トップページとフッターから、記事へ行ける", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: ARTICLES[0].title }).click();
  await expect(page).toHaveURL(`/articles/${ARTICLES[0].slug}`);

  // フッター（contentinfo）のリンクから、記事の一覧へ
  await page.getByRole("contentinfo").getByRole("link", { name: "科目Bの解説記事" }).click();
  await expect(page).toHaveURL("/articles");
});
