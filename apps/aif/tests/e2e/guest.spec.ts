/*
  AWS AI プラクティショナーのアプリの通し確認（ゲストの最小版。MX-7 の前半）。
    1. 分野別の練習を始め、全問に答えて提出すると、結果（正答率・分野別・解説）が出る
       複数選択の問題は、決められた数を選ぶまで「解答済み」にならない
    2. 解く前の画面のデータに、正解が入っていない（正解は提出のあとにだけ届く）
    3. スマホ幅（375px）で、トップ・練習・結果の画面が横にはみ出さない
  開発サーバーは AIF_ALLOW_DRAFT=1（下書きの問題も出す）で動かす（playwright.config.ts）。
*/
import { expect, test, type Page } from "@playwright/test";

/** 今の問題に、決められた数だけ選択肢を選ぶ（単一は1つ、複数選択は「（2つ選択）」の数） */
async function answerCurrent(page: Page) {
  const note = page.getByTestId("multi-note");
  const need = (await note.count()) > 0 ? Number((await note.textContent())?.match(/（(\d)つ選択）/)?.[1] ?? 1) : 1;
  const choices = page.getByTestId("question").getByRole("button", { pressed: false });
  for (let i = 0; i < need; i++) await choices.first().click();
}

/** 分野1の練習を始めて、全問に答えて提出する */
async function solvePractice(page: Page) {
  await page.goto("/practice/1");
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  for (let i = 0; i < 10; i++) {
    await answerCurrent(page);
    if (i < 9) await page.getByRole("button", { name: "次へ" }).click();
  }
  await expect(page.getByTestId("answered-count")).toHaveText("解答済み 10 / 10");
  await page.getByRole("button", { name: "提出する", exact: true }).click();
  await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
  await expect(page.getByTestId("result")).toBeVisible();
}

test("分野別の練習：10問に答えて提出すると、正答率・分野別の正答率・解説が出る", async ({ page }) => {
  await solvePractice(page);
  await expect(page.getByTestId("score-rate")).toHaveText(/^\d{1,3}%$/);
  await expect(page.getByRole("heading", { name: "分野別の正答率" })).toBeVisible();
  // 10問分の正誤（◯ 正解 か × 不正解）が並ぶ
  await expect(page.getByText(/^(◯ 正解|× 不正解)$/)).toHaveCount(10);
});

test("解く前の画面のデータに、正解・解説が入っていない", async ({ page }) => {
  // 始める前と、始めたあと（startExam の応答を受け取ったあと）のページの中身に、key にしかない項目名が出ないこと
  const responses: string[] = [];
  page.on("response", async (r) => {
    if (r.request().method() === "POST") responses.push(await r.text().catch(() => ""));
  });
  await page.goto("/practice/2");
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  const all = (await page.content()) + responses.join("\n");
  expect(all).not.toContain('"explanation"');
  expect(all).not.toContain('"answer":[');
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("トップ・練習・結果の画面が横にはみ出さない", async ({ page }) => {
    const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    await page.goto("/");
    expect(await noOverflow()).toBe(true);
    await solvePractice(page);
    expect(await noOverflow()).toBe(true);
  });
});

test("模擬試験：65問・残り時間つきで始まり、複数選択は決められた数を選ぶまで解答済みにならない", async ({ page }) => {
  await page.goto("/mock");
  await page.getByRole("button", { name: "模擬試験を始める" }).click();
  await expect(page.getByText("問1 / 65")).toBeVisible();
  await expect(page.getByRole("timer", { name: "残り時間" })).toHaveText(/残り (90:00|89:\d\d)/);
  await expect(page.getByRole("navigation", { name: "問題番号の一覧" }).getByRole("button")).toHaveCount(65);

  // 複数選択の問題を探す（番号の一覧から順に開く）
  for (let i = 0; i < 65; i++) {
    if ((await page.getByTestId("multi-note").count()) > 0) break;
    await page.getByRole("button", { name: "次へ" }).click();
  }
  const note = page.getByTestId("multi-note");
  await expect(note).toBeVisible();
  const choices = page.getByTestId("question").getByRole("button", { pressed: false });
  await choices.first().click();
  await expect(page.getByTestId("answered-count")).toHaveText("解答済み 0 / 65"); // 1つだけでは解答済みにならない
  await choices.first().click();
  await expect(page.getByTestId("answered-count")).toHaveText("解答済み 1 / 65");
});
