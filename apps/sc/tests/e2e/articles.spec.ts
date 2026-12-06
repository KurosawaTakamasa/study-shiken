/*
  ================================================================
  解説記事と SEO の通し確認（情報処理安全確保支援士。2026-12-06 の SEO の作業で足した）
  ================================================================
    1. どの記事も開けて、見出し（h1）が1つ、正規の URL（canonical）があり、構造化データ（JSON-LD）がすべて JSON として読めて、
       Article・BreadcrumbList が入っている
    2. 分野ごとの記事から、その分野の練習の回へのリンクがある（記事 → 練習の導線）
    3. 練習の一覧に「分野ごとの解説記事」が出て、模擬試験の一覧にも記事の案内が出る。どちらもパンくずの構造化データがある
    4. スマホの幅（375px）で、どの記事も横にはみ出さない
    5. sitemap.xml に、すべての記事が載っている
    6. 差し込む枠（G-5。2026-12-06）：ネットワークの記事の最後に「PR」の枠が1つ出て、中身は話題に合う候補（ネスペの本・かしめペンチ）のどれか。
       どれが出るかは開くたびにブラウザで決まる（packages/ui/src/PromoRotator.tsx）ので、「候補のどれか」だけを確かめる
  記事の一覧は src/lib/articles.ts の ARTICLES から読む（記事を足すと、このテストも自動でその記事を確かめる）。
*/
import { expect, test, type Page } from "@playwright/test";

import { ARTICLES } from "../../src/lib/articles";

/**
 * ページの中の構造化データ（<script type="application/ld+json">）を、すべて JSON として読んで返す。
 * 読めないものがあれば、JSON.parse がエラーを出してテストが落ちる。
 *
 * @param page 開いているページ
 * @returns 構造化データの並び
 */
async function jsonLds(page: Page): Promise<Record<string, unknown>[]> {
  const texts = await page.locator('script[type="application/ld+json"]').allTextContents();
  return texts.map((t) => JSON.parse(t) as Record<string, unknown>);
}

/** 分野ごとの記事と、その記事から行ける練習の回（記事の中の ArticleCta の行き先と同じ） */
const DOMAIN_ARTICLE_PRACTICE: Record<string, string[]> = {
  "sc-a2-crypto-auth": ["/sets/sc-p1-01"],
  "sc-a2-network": ["/sets/sc-p3-01", "/sets/sc-p6-01"],
  "sc-a2-attacks-web": ["/sets/sc-p2-01", "/sets/sc-p4-01"],
  "sc-a2-management-law": ["/sets/sc-p5-01"],
};

for (const a of ARTICLES) {
  test(`記事 ${a.slug}：h1・canonical・構造化データ`, async ({ page }) => {
    const res = await page.goto(`/articles/${a.slug}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(a.title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/articles/${a.slug}$`));
    const types = (await jsonLds(page)).map((j) => j["@type"]);
    expect(types).toContain("Article");
    expect(types).toContain("BreadcrumbList");
    // 分野ごとの記事は、その分野の練習の回へリンクしている
    for (const href of DOMAIN_ARTICLE_PRACTICE[a.slug] ?? []) {
      await expect(page.locator(`main a[href="${href}"]`).first()).toBeVisible();
    }
  });
}

test("練習の一覧に分野ごとの解説記事、模擬試験の一覧に記事の案内が出て、パンくずの構造化データがある", async ({ page }) => {
  await page.goto("/practice");
  const practice = page.getByTestId("practice-articles");
  await expect(practice.locator('a[href="/articles/sc-a2-crypto-auth"]')).toBeVisible();
  expect((await jsonLds(page)).map((j) => j["@type"])).toContain("BreadcrumbList");

  await page.goto("/mock");
  await expect(page.getByTestId("mock-articles").locator('a[href="/articles/sc-a2-study-plan"]')).toBeVisible();
  expect((await jsonLds(page)).map((j) => j["@type"])).toContain("BreadcrumbList");
});

test("回のページにパンくずの構造化データがあり、題名の空白が1つ", async ({ page }) => {
  await page.goto("/sets/sc-mock-01");
  expect((await jsonLds(page)).map((j) => j["@type"])).toContain("BreadcrumbList");
  await expect(page).toHaveTitle(/^支援士 模擬試験 第1回｜/);
});

test.describe("スマホの幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  // 記事には表（例題の解答群など）が多いので、スマホの幅で横にはみ出さないかを、記事ごとに確かめる（mobile.spec.ts と同じ確かめ方）
  test("どの記事も横にはみ出さない", async ({ page }) => {
    for (const a of ARTICLES) {
      await page.goto(`/articles/${a.slug}`);
      const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(scroll, a.slug).toBeLessThanOrEqual(client);
    }
  });
});

test("差し込む枠（G-5）：ネットワークの記事の最後に PR の枠が1つ出て、中身は話題に合う候補のどれか", async ({ page }) => {
  await page.goto("/articles/sc-a2-network");
  const slot = page.getByTestId("promo-slot");
  await expect(slot).toHaveCount(1);
  // 見えている候補は1つだけ（ほかの候補は、場所だけ取って見えない）
  const shown = slot.locator('[data-promo-shown="true"] [data-testid="promo-slot-item"]');
  await expect(shown).toHaveCount(1);
  await expect(shown).toBeVisible();
  // 支援士の本2冊（話題 security）も、この記事の話題に合うので候補に入る。
  // 『ネスペR4』は別の試験の本なので、2026-12-06 の開発者の決定で外した（候補はこの3つ）
  expect(["book-sc-kyokasho-2027", "book-sc-security-gijutsu", "goods-crimp-tool"]).toContain(await shown.getAttribute("data-promo-id"));
  // 話題に合わない候補（どの試験にも合う充電器・キーボード）は、候補にも入らない
  await expect(slot.locator('[data-promo-id="goods-anker-charger"], [data-promo-id="goods-logicool-keyboard"]')).toHaveCount(0);
  // PR の札・Amazon の決まりの表示・リンクの印（sponsored・新しいタブ）
  await expect(shown.getByTestId("promo-pr")).toHaveText("PR");
  await expect(shown.getByTestId("promo-notice")).toContainText("Amazonのアソシエイトとして、スタディしけんは適格販売により収入を得ています。");
  const link = shown.getByTestId("promo-slot-card");
  await expect(link).toHaveAttribute("rel", "sponsored noopener");
  await expect(link).toHaveAttribute("target", "_blank");
  // Amazon の短い URL（amzn.to。かしめペンチ）と、商品ページに tag を付けた URL（www.amazon.co.jp/dp/…。本）の2つの形がある
  await expect(link).toHaveAttribute("href", /^https:\/\/(amzn\.to\/|www\.amazon\.co\.jp\/dp\/)/);
  // 外の画像を読み込まない（枠の中に img がない）
  await expect(slot.locator("img")).toHaveCount(0);
  // 「次のステップ」の後、記事の案内（「関連する記事」、それがない記事では「ほかの記事」）の前
  const slotBox = await slot.boundingBox();
  const nextBox = await page.getByTestId("roadmap-next").boundingBox();
  const relatedBox = await page.getByRole("heading", { name: /^(関連する記事|ほかの記事)$/ }).first().boundingBox();
  expect(slotBox && nextBox && relatedBox && nextBox.y < slotBox.y && slotBox.y < relatedBox.y).toBe(true);
});

test("sitemap.xml に、すべての記事が載っている", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const a of ARTICLES) expect(sitemap, a.slug).toContain(`/articles/${a.slug}<`);
});
