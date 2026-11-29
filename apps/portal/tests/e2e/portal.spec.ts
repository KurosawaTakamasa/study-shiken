/*
  入口のサイト（study-shiken.com）の通し確認（MX-5）。
    1. トップが開け、基本情報のカードのボタンが fe.study-shiken.com を指す
    2. AWS AI プラクティショナーのカードも「公開中」で、aif.study-shiken.com を指す（2026-11-29 に公開）
    3. 運営者のページに肩書きが出て、名前は出ない
    4. スマホ幅（375px）で横にはみ出さない
*/
import { expect, test } from "@playwright/test";

test("トップ：基本情報のカードは fe.study-shiken.com へ、AWS AI のカードは aif.study-shiken.com へ（どちらも公開中）", async ({ page }) => {
  const res = await page.goto("/");
  expect(res?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1, name: "スタディしけん" })).toBeVisible();

  const fe = page.getByTestId("exam-fe");
  await expect(fe.getByTestId("exam-status")).toHaveText(/公開中/);
  await expect(fe.getByRole("link")).toHaveAttribute("href", "https://fe.study-shiken.com");

  const aif = page.getByTestId("exam-aif");
  await expect(aif.getByTestId("exam-status")).toHaveText(/公開中/);
  await expect(aif.getByRole("link")).toHaveAttribute("href", "https://aif.study-shiken.com");

  await expect(page.getByTestId("news")).toContainText("2026年11月29日");
  // 非公式の表記
  await expect(page.locator("footer")).toContainText("関係のない非公式の学習サイト");
});

test("運営者のページ：肩書きが出て、構造化データ（AboutPage）がある", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1, name: "運営者について" })).toBeVisible();
  await expect(page.locator("main")).toContainText("専門学校で情報処理技術者試験の授業を担当する教員");
  const types = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((s) => s.map((x) => JSON.parse(x.textContent ?? "{}")["@type"]));
  expect(types).toContain("AboutPage");
});

test("トップの正規の URL と構造化データ（WebSite・Organization）", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://study-shiken.com");
  const types = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((s) => s.map((x) => JSON.parse(x.textContent ?? "{}")["@type"]));
  expect(types).toEqual(expect.arrayContaining(["WebSite", "Organization"]));
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 800 } });
  test("トップと運営者のページが横にはみ出さない", async ({ page }) => {
    for (const path of ["/", "/about"]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });
});

test("利用規約とプライバシーポリシーは入口のサイトにあり、すべてのサイトが対象（2026-11-29 に基本情報のサイトから移した）", async ({ page }) => {
  await page.goto("/legal/terms");
  await expect(page.getByRole("heading", { level: 1, name: "利用規約" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "第3条（料金）" })).toBeVisible();
  await expect(page.getByText(/aif\.study-shiken\.com/).first()).toBeVisible();
  await expect(page.getByText(/改定日：2026年11月29日/)).toBeVisible();
  // 規約の中のプライバシーポリシーへのリンクは、同じ入口のサイトの中
  await page.getByRole("link", { name: "プライバシーポリシー" }).first().click();
  await expect(page).toHaveURL(/\/legal\/privacy$/);
  await expect(page.getByRole("heading", { level: 2, name: "3. 本サービスのサイトの間での取扱い" })).toBeVisible();
  // フッターのリンクも入口の中を指す
  await expect(page.locator("footer").getByRole("link", { name: "利用規約" })).toHaveAttribute("href", "/legal/terms");
});

test("SEO（2026-11-29）：トップに特長・基本情報と AWS AI の比べ方・解説記事・よくある質問と、構造化データ（ItemList・FAQPage）がある", async ({ page }) => {
  await page.goto("/");
  for (const name of ["スタディしけんの特長", "基本情報と AWS AI の比べ方", "試験の解説記事", "よくある質問"]) {
    await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
  }
  // 解説記事のリンクは、各試験のサイトの記事を指す
  await expect(page.locator('a[href="https://fe.study-shiken.com/articles/kamoku-b-overview"]')).toBeVisible();
  await expect(page.locator('a[href="https://aif.study-shiken.com/articles/aif-overview"]')).toBeVisible();
  // 構造化データ：画面の質問の数と、FAQPage の質問の数が同じ
  const types = await page.locator('script[type="application/ld+json"]').allTextContents();
  const data = types.map((t) => JSON.parse(t));
  expect(data.map((d) => d["@type"])).toEqual(expect.arrayContaining(["WebSite", "ItemList", "FAQPage"]));
  const faq = data.find((d) => d["@type"] === "FAQPage");
  const shown = await page.getByRole("region", { name: "よくある質問" }).getByRole("heading", { level: 3 }).count();
  expect(faq.mainEntity).toHaveLength(shown);
});
