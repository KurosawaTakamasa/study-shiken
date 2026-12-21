/*
  見た目の確認用のスクリーンショット（1280px と 375px）。テストというより、人が目で見るための画像を作るもの。
  SHOTS_DIR（画像を置くフォルダ）を指定したときだけ動きます（ふだんの E2E では動かさない。画像をリポジトリに入れないため）。
  例：SHOTS_DIR=/tmp/joho1-shots npx playwright test zz-shots
  撮るもの：トップ・解答の画面（第1問・第3問のプログラム）・結果の画面（解説を開いたところ）、
           用語集・用語のページ・カード（めくったところ）・4択（答えたところ）・論点のページ・記事（2026-11-29）
*/
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

const DIR = process.env.SHOTS_DIR;

/** 画面の幅ごとに撮る */
for (const [name, width] of [
  ["1280", 1280],
  ["375", 375],
] as const) {
  test.describe(`スクリーンショット ${name}px`, () => {
    test.skip(!DIR, "SHOTS_DIR を指定したときだけ撮る");
    test.use({ viewport: { width, height: 900 } });

    test("トップ・解答・結果", async ({ page }) => {
      const shot = (file: string) => page.screenshot({ path: path.join(DIR!, `${name}-${file}.png`), fullPage: true });
      await page.goto("/joho1");
      await shot("top");
      // 出題の入口のタブ（2026-12-01）：「論点の練習」「1問ずつ」を選んだところ
      await page.getByRole("tab", { name: "論点の練習" }).click();
      await page.waitForTimeout(400); // タブの線の色が変わる動き（transition）が終わってから撮る
      await page.getByTestId("home-entry").screenshot({ path: path.join(DIR!, `${name}-top-tab-practice.png`) });
      await page.getByRole("tab", { name: "1問ずつ" }).click();
      await page.waitForTimeout(400);
      await page.getByTestId("home-entry").screenshot({ path: path.join(DIR!, `${name}-top-tab-single.png`) });
      await page.goto("/joho1/sets/j1-mock-01");
      await page.getByRole("button", { name: "模擬試験を始める" }).click();
      await expect(page.getByTestId("question")).toBeVisible();
      await page.getByRole("button", { name: "ア に ② をマーク" }).click();
      await shot("solve-q1");
      await page.getByRole("navigation", { name: "問題の一覧" }).getByRole("button", { name: /第3問/ }).click();
      await page.getByRole("button", { name: "ア に ② をマーク" }).click();
      await page.getByRole("button", { name: "エ に 6 をマーク" }).click();
      await shot("solve-q3");
      await submitAll(page);
      await shot("result");
    });

    test("1問ずつ（分野のチェック・答えたあとの解説）", async ({ page }) => {
      const shot = (file: string) => page.screenshot({ path: path.join(DIR!, `${name}-${file}.png`), fullPage: true });
      await page.goto("/joho1/single?area=1,3");
      await expect(page.getByTestId("single-setup-counts")).toContainText("この範囲の問題");
      // 記録を読み終えると「開始する」が押せるようになる。色が変わる動きが終わってから撮る
      await expect(page.getByRole("button", { name: "開始する" })).toBeEnabled();
      await page.waitForTimeout(400);
      await shot("single-setup");
      await page.getByRole("button", { name: "すべて外す" }).click();
      await page.waitForTimeout(400);
      await page.getByTestId("single-setup").screenshot({ path: path.join(DIR!, `${name}-single-setup-none.png`) });
      await page.getByRole("button", { name: "すべて選ぶ" }).click();
      await page.getByRole("button", { name: "開始する" }).click();
      await expect(page.getByTestId("question")).toBeVisible();
      const rows = page.getByTestId("answer-sheet").locator('[data-testid^="sheet-row-"]');
      for (let i = 0; i < (await rows.count()); i++) await rows.nth(i).getByRole("button").first().click();
      await page.getByRole("button", { name: "解答する" }).click();
      await expect(page.getByTestId("single-explanation")).toBeVisible();
      await shot("single-answered");
      await page.getByTestId("single-explanation").screenshot({ path: path.join(DIR!, `${name}-single-explanation.png`) });
    });

    test("用語・論点・記事", async ({ page }) => {
      const shot = (file: string, fullPage = true) => page.screenshot({ path: path.join(DIR!, `${name}-${file}.png`), fullPage });
      await page.goto("/joho1/words");
      await shot("words");
      await page.goto("/joho1/words/array");
      await shot("word-page");
      await page.goto("/joho1/words/cards");
      await page.getByRole("button", { name: /カードで覚える/ }).click();
      await page.getByRole("button", { name: "めくって意味を見る" }).click();
      await shot("cards", false);
      await page.goto("/joho1/words/quiz");
      await page.getByRole("button", { name: /4択で確かめる/ }).click();
      await page.getByTestId("quiz-choice").nth(1).click();
      await shot("quiz", false);
      await page.goto("/joho1/topics/P01");
      await shot("topic");
      await page.goto("/joho1/articles/joho1-program-notation");
      await shot("article");
    });
  });
}

/** 提出して、結果が出るまで待つ */
async function submitAll(page: Page) {
  await page.getByRole("button", { name: "提出する", exact: true }).click();
  await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
  await expect(page.getByTestId("result")).toBeVisible();
}
