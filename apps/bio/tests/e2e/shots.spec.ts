/*
  画面のスクリーンショットを撮る（目で見て確かめるため）。ふだんの E2E では動かさず、SHOTS_DIR を指定したときだけ動く。
  例：SHOTS_DIR=/tmp/bio-shots npx playwright test shots
  撮るもの：トップ・解答画面（グラフ・図・会話文）・結果を、1280px と 375px の幅で。
*/
import { expect, test } from "@playwright/test";

const DIR = process.env.SHOTS_DIR;

for (const [name, width] of [
  ["1280", 1280],
  ["375", 375],
] as const) {
  test.describe(`${name}px`, () => {
    test.use({ viewport: { width, height: 900 } });
    test.skip(!DIR, "SHOTS_DIR を指定したときだけ撮る");

    test(`スクリーンショット ${name}px`, async ({ page }) => {
      await page.goto("/");
      await page.screenshot({ path: `${DIR}/${name}-top.png`, fullPage: true });
      await page.goto("/sets/bio-kiso-mock-sample");
      await page.getByRole("button", { name: "模擬試験を始める" }).click();
      await expect(page.getByTestId("question")).toBeVisible();
      const nav = page.getByRole("navigation", { name: "問題の一覧" }).getByRole("button");
      const n = await nav.count();
      for (let i = 0; i < n; i++) {
        await nav.nth(i).click();
        await expect(page.getByTestId("question")).toBeVisible();
        const rows = page.getByTestId("mark-row");
        for (let r = 0; r < (await rows.count()); r++) await rows.nth(r).getByRole("button").nth(r % 2).click();
        await page.screenshot({ path: `${DIR}/${name}-q${i + 1}.png`, fullPage: true });
      }
      await page.getByRole("button", { name: "提出する", exact: true }).click();
      await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
      await expect(page.getByTestId("result")).toBeVisible();
      for (const b of await page.getByRole("button", { name: "解説を見る" }).all()) await b.click();
      await page.screenshot({ path: `${DIR}/${name}-result.png`, fullPage: true });
    });
  });
}
