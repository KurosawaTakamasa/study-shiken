/*
  ================================================================
  用語集の通し確認（2026-12-06。情報処理安全確保支援士）
  ================================================================
    1. /glossary：分類ごとの一覧が出て、上の欄に文字を入れると、合う語だけが残る（ブラウザの中だけで絞り込む）
    2. /glossary/<slug>：用語の詳しい解説・関係する用語・練習へのリンク・出典が出る。一覧にない slug は 404
    3. ゲストで分野1の練習 第1回を解くと、結果の画面の解説の中の用語が、用語のページへのリンクになっている
       （結果は画面の中にだけあるので、新しいタブで開くリンク）
    4. フッターと記事の一覧から、用語集へ行ける
*/
import { expect, test } from "@playwright/test";

import { EXAM } from "./exam";
import { answerAllAndSubmit } from "./helpers";

test("用語集の一覧：分類ごとに並び、文字を入れると合う語だけが残る", async ({ page }) => {
  await page.goto("/sc/glossary");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("用語集");
  const items = page.getByTestId("glossary-item");
  const total = await items.count();
  expect(total).toBeGreaterThan(100);
  // 構造化データ（DefinedTermSet）がある
  // （<script> の中の文字は、Playwright の hasText では読めないので、中身を取り出して調べる）
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.some((t) => t.includes('"DefinedTermSet"'))).toBe(true);

  // 全角の英字・小文字でも合う（NFKC・大文字小文字をそろえる）
  await page.getByTestId("glossary-filter").fill("ａｅｓ");
  await expect(page.getByTestId("glossary-count")).toContainText("語が合います");
  await expect(items.filter({ visible: true }).filter({ hasText: "AES" }).first()).toBeVisible();
  const shown = await items.filter({ visible: true }).count();
  expect(shown).toBeGreaterThan(0);
  expect(shown).toBeLessThan(total);

  // ひらがなで入れても、カタカナの語に合う
  await page.getByTestId("glossary-filter").fill("ふぁいあうぉーる");
  await expect(items.filter({ visible: true }).filter({ hasText: "ファイアウォール" }).first()).toBeVisible();

  // 合う語がないとき
  await page.getByTestId("glossary-filter").fill("そんなようごはない");
  await expect(page.getByTestId("glossary-empty")).toBeVisible();
  await expect(items.filter({ visible: true })).toHaveCount(0);
});

test("用語のページ：詳しい解説・関係する用語・練習・出典が出る。知らない slug は 404", async ({ page, request }) => {
  await page.goto("/sc/glossary/aes");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("AESとは");
  await expect(page.getByTestId("glossary-summary")).not.toBeEmpty();
  await expect(page.getByTestId("explanation")).toBeVisible();
  await expect(page.getByTestId("glossary-related").getByRole("link").first()).toBeVisible();
  await expect(page.getByTestId("glossary-practice")).toContainText("分野1");
  await expect(page.getByTestId("glossary-sources").getByRole("listitem").first()).toBeVisible();
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.some((t) => t.includes('"DefinedTerm"'))).toBe(true);
  expect(ld.some((t) => t.includes('"BreadcrumbList"'))).toBe(true);
  // 関係する用語へ移れる
  await page.getByTestId("glossary-related").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/glossary\/[a-z0-9-]+$/);
  await expect(page.getByTestId("glossary-term")).toBeVisible();

  const res = await request.get("/sc/glossary/no-such-term");
  expect(res.status()).toBe(404);
});

test("ゲストで分野1の練習 第1回を解くと、解説の中の用語が用語集へのリンクになる", async ({ page }) => {
  await page.goto(`/sc/sets/${EXAM}-p1-01`);
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  await answerAllAndSubmit(page, 10);
  // 解説をすべて開く（はじめは不正解の問題だけが開いている）
  // 押すと「解説を閉じる」に変わるので、「解説を見る」がなくなるまで、先頭を押す
  const toggles = page.getByRole("button", { name: "解説を見る", exact: true });
  while ((await toggles.count()) > 0) await toggles.first().click();
  const links = page.locator("[data-glossary-link]");
  await expect(links.first()).toBeVisible();
  // 結果は画面の中にだけあるので、新しいタブで開くリンク
  await expect(links.first()).toHaveAttribute("target", "_blank");
  await expect(links.first()).toHaveAttribute("href", /^\/sc\/glossary\/[a-z0-9-]+$/);
  // 行き先のページが開ける
  const href = await links.first().getAttribute("href");
  const res = await page.request.get(href!);
  expect(res.status()).toBe(200);
});

test("フッターと記事の一覧から、用語集へ行ける", async ({ page }) => {
  await page.goto("/sc");
  await expect(page.locator("footer").getByRole("link", { name: "用語集" })).toHaveAttribute("href", "/sc/glossary");
  await page.goto("/sc/articles");
  await page.getByTestId("article-list-glossary").getByRole("link").click();
  await expect(page).toHaveURL(/\/glossary$/);
});
