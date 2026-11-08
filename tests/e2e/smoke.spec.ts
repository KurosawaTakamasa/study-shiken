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
