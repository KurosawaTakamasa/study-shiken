/*
  いちばん基本の通し確認：トップページが開けること。
  画面を作り始める M0.5 以降で、問題の表示や解答の流れのテストをここに増やします。
*/
import { expect, test } from "@playwright/test";

test("トップページが開ける", async ({ page }) => {
  // async / await ＝ 時間のかかる処理（ページの読み込みなど）が終わるのを待ってから次へ進む書き方
  const response = await page.goto("/");
  expect(response?.ok()).toBe(true);
  await expect(page.locator("body")).toBeVisible();
});

test("フッターから法務ページ（特定商取引法・利用規約・プライバシーポリシー）を開ける", async ({ page }) => {
  for (const [label, url] of [
    ["特定商取引法に基づく表記", "/legal/tokushoho"],
    ["利用規約", "/legal/terms"],
    ["プライバシーポリシー", "/legal/privacy"],
  ]) {
    await page.goto("/");
    await page.getByRole("contentinfo").getByRole("link", { name: label }).click();
    await expect(page).toHaveURL(url);
    await expect(page.getByRole("heading", { level: 1, name: label })).toBeVisible();
    // 公開前に埋めるはずの印（【要記入】）が残っていないこと
    await expect(page.getByText("要記入")).toHaveCount(0);
  }
});
