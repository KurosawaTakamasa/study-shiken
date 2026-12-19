/*
  ================================================================
  表示の切り替え（フッターの「表示：スマートフォン｜PC」と「色」。2026-12-06 開発者の依頼。docs/design/brand.md の 10章）
  ================================================================
    1. PC の幅で「スマートフォン」を選ぶと、スマホの見た目（下のタブバー・メニューのボタン）になり、読み込み直しても覚えている。
       「画面の幅に合わせる」で、もとの PC の見た目に戻る
    2. スマホの幅で「PC」を選ぶと、PC の見た目（タブバーなし・ヘッダーにリンクが並ぶ）になり、読み込み直しても覚えている
    3. 色で「暗い」を選ぶと暗い表示（<html> の is-dark）になり、読み込み直しても覚えている。「明るい」で戻る
  選んだものはその端末のブラウザ（localStorage）に覚えるので、テストごとに新しいブラウザ（Playwright の既定）で始まる。
  共通の部品（packages/ui の DisplaySwitcher・display-prefs）なので、代表としてこのサイトで確かめる。
*/
import { expect, test } from "@playwright/test";

test("PC の幅で「スマートフォン」を選ぶと、スマホの見た目になり、読み込み直しても覚えている", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/clf");
  const footer = page.getByRole("contentinfo");
  const tabbar = page.getByTestId("bottom-tabbar");
  // 最初は PC の見た目：タブバーは出ず、ヘッダーにリンクが並ぶ
  await expect(footer.getByTestId("view-current")).toHaveText("PC");
  await expect(tabbar).toBeHidden();
  await expect(page.getByRole("navigation", { name: "出題モード" })).toBeVisible();

  await footer.getByTestId("view-switch-sp").click();
  await expect(page.locator("html")).toHaveClass(/view-sp/);
  await expect(tabbar).toBeVisible();
  await expect(page.getByRole("button", { name: "メニュー" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "出題モード" })).toBeHidden();

  // 読み込み直しても覚えている（localStorage）
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/view-sp/);
  await expect(tabbar).toBeVisible();
  await expect(footer.getByTestId("view-current")).toHaveText("スマートフォン");

  // 「画面の幅に合わせる」で戻る
  await footer.getByTestId("view-switch-auto").click();
  await expect(page.locator("html")).not.toHaveClass(/view-sp/);
  await expect(tabbar).toBeHidden();
});

test("スマホの幅で「PC」を選ぶと、PC の見た目になり、読み込み直しても覚えている", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/clf");
  const footer = page.getByRole("contentinfo");
  await expect(page.getByTestId("bottom-tabbar")).toBeVisible();
  await footer.getByTestId("view-switch-pc").click();
  await expect(page.locator("html")).toHaveClass(/view-pc/);
  await expect(page.getByTestId("bottom-tabbar")).toBeHidden();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/view-pc/);
  await expect(page.getByTestId("bottom-tabbar")).toBeHidden();
  await expect(page.getByRole("navigation", { name: "出題モード" })).toBeVisible();
});

test("色で「暗い」を選ぶと暗い表示になり、読み込み直しても覚えている", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/clf");
  const footer = page.getByRole("contentinfo");
  const html = page.locator("html");
  // PC の見た目では、端末の設定にかかわらず、最初は明るい（開発者の決定「PC は今のまま」）
  await expect(html).not.toHaveClass(/is-dark/);
  await footer.getByTestId("theme-switch-dark").click();
  await expect(html).toHaveClass(/is-dark/);
  // 背景の色が、暗い表示の色（#0f1218）に変わっている
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(15, 18, 24)");
  await page.reload();
  await expect(html).toHaveClass(/is-dark/);
  await footer.getByTestId("theme-switch-light").click();
  await expect(html).not.toHaveClass(/is-dark/);
});
