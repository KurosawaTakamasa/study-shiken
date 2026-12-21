/*
  ================================================================
  スマホの通し確認（375px。AWS 認定 CLF・SAA・DVA で共通の中身）
  ================================================================
    1. ヘッダーは1段で、リンクは「メニュー」ボタンの中。開け閉めでき、Esc で閉じるとフォーカスがボタンに戻る
    2. 解答画面：問題番号の一覧は「一覧」ボタンで開く板に出て、番号を押すとその問題へ移って閉じる
    3. どのページも、横にはみ出さない（ページ全体が横にずれない）
    4. PC の幅（1280px）では、メニューボタンは出ず、ヘッダーにリンクが並ぶ
  ゲストの画面だけを使うので、ログインは要らない。
  DVA は、回ができるまで（exam.ts の HAS_SETS）、回を開く 2 を飛ばし、3 は回のページを除いて確かめる（2026-12-21）。
*/
import { expect, test, type Page } from "@playwright/test";

import { EXAM, HAS_SETS } from "./exam";

/**
 * ページが横にはみ出していないか（文書の幅が、画面の幅より広くないか）。
 *
 * @param page ブラウザのページ
 */
async function expectNoHorizontalScroll(page: Page) {
  const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(scroll).toBeLessThanOrEqual(client);
}

test.describe("スマホの幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("ヘッダーのメニューは開け閉めでき、Esc で閉じるとフォーカスがボタンに戻る", async ({ page }) => {
    await page.goto("/dva");
    const button = page.getByRole("button", { name: "メニュー" });
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("navigation", { name: "出題モード" })).toBeHidden();
    await button.click();
    const menu = page.getByRole("navigation", { name: "メニュー" });
    for (const name of ["模擬試験", "分野別の練習", "1問ずつ"]) await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();
    await button.click();
    await menu.getByRole("link", { name: "分野別の練習", exact: true }).click();
    await expect(page).toHaveURL(/\/practice$/);
  });

  test("解答画面：一覧ボタンで問題番号の板を開き、番号を押すとその問題へ移って閉じる", async ({ page }) => {
    test.skip(!HAS_SETS, "回がまだない（問題を変換して回を組むまで）");
    await page.goto(`/dva/sets/${EXAM}-mock-01`);
    await page.getByRole("button", { name: "模擬試験を始める" }).click();
    await expect(page.getByTestId("question")).toBeVisible();
    const grid = page.getByRole("navigation", { name: "問題番号の一覧" });
    await expect(grid).toBeHidden();
    await page.getByRole("button", { name: "一覧" }).click();
    await expect(grid).toBeVisible();
    await grid.getByRole("button", { name: /^問5（/ }).click();
    await expect(grid).toBeHidden();
    await expect(page.getByText("問5 / 65")).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("おもなページが横にはみ出さない", async ({ page }) => {
    const paths = ["/", "/mock", "/practice", ...(HAS_SETS ? [`/sets/${EXAM}-p1-01`] : []), "/articles", "/login", "/single", "/mypage"];
    for (const path of paths) {
      await page.goto(path === "/" ? "/dva" : `/dva${path}`);
      await expectNoHorizontalScroll(page);
    }
  });
});

test.describe("PC の幅（1280px）", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("メニューボタンは出ず、ヘッダーにリンクが並ぶ", async ({ page }) => {
    await page.goto("/dva");
    await expect(page.getByRole("button", { name: "メニュー" })).toBeHidden();
    const nav = page.getByRole("navigation", { name: "出題モード" });
    for (const name of ["模擬試験", "分野別の練習", "1問ずつ"]) await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
  });
});
