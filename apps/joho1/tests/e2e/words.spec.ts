/*
  用語を覚える機能と、用語・論点・記事のページ（SEO）の通し確認（2026-11-29）。
    1. カード：めくると意味が出て、「覚えた」「まだ」で次へ進み、記録が端末（localStorage）に残る。開き直しても数が残る
    2. 4択：選ぶと正解・まちがいが出て、「次へ」で進み、記録が残る。論点のページからの「?topic=」で範囲がその論点になる
    3. 用語のページ：意味・出典・関係する論点。構造化データ（DefinedTerm・BreadcrumbList・FAQPage）と正規の URL・SNS の画像
    4. 用語集・論点・記事のページの構造化データ（DefinedTermSet の運営者の @id は入口のサイトと同じ）
    5. 公開の前（SITE_PUBLIC が false）なので、新しいページも noindex のまま
    6. スマホ幅（375px）で、用語の画面・用語のページ・論点・記事が横にはみ出さない
  用語の slug は packages/joho1-core/src/words/ のデータのものを使います（array＝配列。重要度がいちばん高い論点 P01 の用語）。
*/
import { expect, test, type Page } from "@playwright/test";

import { expectedPortalOrigin } from "./portal-origin";

/** localStorage の用語の覚え具合（src/lib/word-progress.ts の WORD_PROGRESS_KEY） */
async function progressOf(page: Page): Promise<Record<string, { level: number; due: string; seen: number }>> {
  return page.evaluate(() => JSON.parse(window.localStorage.getItem("joho1.word-progress.v1") ?? "{}"));
}

/** ページの構造化データ（JSON-LD）をすべて読む */
async function jsonLd(page: Page): Promise<Record<string, unknown>[]> {
  const texts = await page.locator('script[type="application/ld+json"]').allTextContents();
  return texts.map((t) => JSON.parse(t));
}

test("カード：めくって「覚えた」「まだ」で進み、記録が端末に残る", async ({ page }) => {
  await page.goto("/joho1/words/cards");
  await expect(page.getByTestId("word-local-note")).toContainText("この端末のブラウザの中だけ");
  await page.getByRole("button", { name: /カードで覚える/ }).click();
  const term1 = await page.getByTestId("card-term").textContent();
  await expect(page.getByTestId("card-back")).toHaveCount(0); // めくる前は意味が見えない
  await page.getByRole("button", { name: "めくって意味を見る" }).click();
  await expect(page.getByTestId("card-back")).toBeVisible();
  await page.getByRole("button", { name: "覚えた", exact: true }).click();
  await expect(page.getByTestId("trainer-count")).toContainText("答えた数 1");
  // 2枚め：「まだ」
  await expect(page.getByTestId("card-term")).not.toHaveText(term1 ?? "");
  await page.getByRole("button", { name: "めくって意味を見る" }).click();
  await page.getByRole("button", { name: "まだ", exact: true }).click();

  const p = await progressOf(page);
  const levels = Object.values(p).map((x) => x.level).sort();
  expect(levels).toEqual([0, 1]); // 覚えた用語は段階1（1日後）、まだの用語は段階0（今日また出す）

  // 開き直しても、覚えた数・今日の復習の数が残っている
  await page.reload();
  const summary = page.getByTestId("progress-summary");
  await expect(summary).toContainText("覚えた1");
  await expect(summary).toContainText("今日の復習1");
});

test("4択：選ぶと正誤が出て、記録が残る。?topic= で範囲がその論点になる", async ({ page }) => {
  await page.goto("/joho1/words/quiz?topic=A02");
  await expect(page.getByTestId("scope-name")).toContainText("A02");
  await page.getByRole("button", { name: "用語から意味を選ぶ" }).click();
  await page.getByRole("button", { name: /4択で確かめる/ }).click();
  await expect(page.getByTestId("quiz-choice")).toHaveCount(4);
  await page.getByTestId("quiz-choice").first().click();
  await expect(page.getByTestId("quiz-feedback")).toBeVisible();
  await expect(page.getByText("正解", { exact: true })).toBeVisible(); // 正解の選択肢に「正解」の文字
  await page.getByRole("button", { name: "次へ" }).click();
  await expect(page.getByTestId("trainer-count")).toContainText("答えた数 1");
  expect(Object.keys(await progressOf(page))).toHaveLength(1);
});

test("用語のページ：意味・出典・論点への道と、構造化データ・正規の URL・SNS の画像", async ({ page, request }) => {
  await page.goto("/joho1/words/array");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("とは");
  await expect(page.getByTestId("word-meaning")).not.toBeEmpty();
  await expect(page.getByTestId("word-sources").getByRole("link").first()).toHaveAttribute("href", /^https:\/\//);
  await expect(page.getByRole("link", { name: /^P01 / }).first()).toHaveAttribute("href", "/joho1/topics/P01");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://study-shiken.com/joho1/words/array");

  const ld = await jsonLd(page);
  const term = ld.find((x) => x["@type"] === "DefinedTerm");
  expect(term?.inDefinedTermSet).toBe("https://study-shiken.com/joho1/words#termset");
  expect(ld.some((x) => x["@type"] === "BreadcrumbList")).toBe(true);
  expect(ld.some((x) => x["@type"] === "FAQPage")).toBe(true);

  // SNS の画像は、この用語専用の画像（PNG）
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(og).toContain("/words/array/opengraph-image");
  const img = await request.get(new URL(og!).pathname);
  expect(img.headers()["content-type"]).toContain("image/png");
});

test("用語集・論点・記事のページの構造化データ", async ({ page }) => {
  await page.goto("/joho1/words");
  const set = (await jsonLd(page)).find((x) => x["@type"] === "DefinedTermSet") as Record<string, unknown> & {
    hasDefinedTerm: unknown[];
    publisher: { "@id": string };
  };
  expect(set.hasDefinedTerm.length).toBeGreaterThanOrEqual(140);
  // 入口のサイトの URL は、dev の Worker に当てるときは dev の入口になる（portal-origin.ts）
  expect(set.publisher["@id"]).toBe(`${expectedPortalOrigin()}/#organization`);

  await page.goto("/joho1/topics/P01");
  await expect(page.getByTestId("topic-words").getByRole("link").first()).toHaveAttribute("href", /^\/joho1\/words\//);
  expect((await jsonLd(page)).some((x) => x["@type"] === "BreadcrumbList")).toBe(true);

  await page.goto("/joho1/articles/joho1-overview");
  const types = (await jsonLd(page)).map((x) => x["@type"]);
  expect(types).toEqual(expect.arrayContaining(["Article", "BreadcrumbList", "FAQPage"]));
});

test("公開のあと（2026-11-29〜）：用語・論点・記事のページは検索に載せる（noindex がない）", async ({ page }) => {
  for (const path of ["/words", "/words/array", "/topics", "/topics/P01", "/articles", "/articles/joho1-overview"]) {
    await page.goto(path === "/" ? "/joho1" : `/joho1${path}`); // 住所の頭 /joho1 を付けて開く（2026-12-21）
    // robots のメタタグがないページもあるので、待たずに今ある分だけを読む（なければ空の文字）
    const robots = await page.evaluate(() => document.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "");
    expect(robots, path).not.toMatch(/noindex/);
  }
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("用語の画面・用語のページ・論点・記事が横にはみ出さない", async ({ page }) => {
    const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    for (const path of ["/words", "/words/array", "/topics", "/topics/P01", "/articles/joho1-program-notation"]) {
      await page.goto(path === "/" ? "/joho1" : `/joho1${path}`); // 住所の頭 /joho1 を付けて開く（2026-12-21）
      expect(await noOverflow(), path).toBe(true);
    }
    await page.goto("/joho1/words/cards");
    expect(await noOverflow()).toBe(true);
    await page.getByRole("button", { name: /カードで覚える/ }).click();
    await page.getByRole("button", { name: "めくって意味を見る" }).click();
    expect(await noOverflow()).toBe(true);
    // 答えのボタンは大きい（高さ 56px 以上。親指で押しやすく）
    const box = await page.getByRole("button", { name: "覚えた", exact: true }).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(56);
    await page.goto("/joho1/words/quiz");
    await page.getByRole("button", { name: /4択で確かめる/ }).click();
    expect(await noOverflow()).toBe(true);
  });
});
