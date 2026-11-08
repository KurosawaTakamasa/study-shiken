/*
  問題プレビュー画面（/preview）の通し確認。
  全問が表示されること、空欄・図・解答群などの部品が表示されること、
  解説を開けることを確かめます。
*/
import fs from "node:fs";
import path from "node:path";

import { expect, test } from "@playwright/test";

// 問題本文のファイルの数（＝表示されるはずの問題の数）
const bodyCount = fs
  .readdirSync(path.join(process.cwd(), "content", "questions", "body"))
  .filter((name) => name.endsWith(".json")).length;

test("全問が表示され、エラーが出ない", async ({ page }) => {
  // ブラウザのコンソールに出たエラーを集めておく（表示の途中で起きたエラーに気づくため）
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/preview");

  await expect(page.locator("article[data-question-id]")).toHaveCount(bodyCount);
  expect(bodyCount).toBeGreaterThanOrEqual(135);

  // 部品が表示されているか（問題番号・空欄の枠・図・解答群）
  await expect(page.getByText("問1").first()).toBeVisible();
  expect(await page.locator("[data-blank]").count()).toBeGreaterThan(100);
  expect(await page.locator("article svg").count()).toBeGreaterThan(0);
  expect(await page.getByText("解答群", { exact: true }).count()).toBe(bodyCount);

  expect(errors).toEqual([]);
});

test("解説を開くと、正解と選択肢ごとの解説が表示される", async ({ page }) => {
  await page.goto("/preview");
  const first = page.locator("article[data-question-id]").first();
  await first.getByText("正解と解説").click();
  await expect(first.getByText("出題のねらい")).toBeVisible();
  await expect(first.getByText("（正解）")).toBeVisible();
});
