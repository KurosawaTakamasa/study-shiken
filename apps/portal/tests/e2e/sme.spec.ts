import { expect, test } from "@playwright/test";

for (const past of [false, true]) {
  test(`中小企業診断士の${past ? "過去問" : "練習問題"}を解く`, async ({ page }) => {
    await page.goto("/");
    const link = page.getByTestId("exam-sme").getByRole("link");
    await expect(link).toHaveAttribute("href", "/sme");
    await link.click();
    await expect(page.locator("#subjects .subj")).toHaveCount(7);
    if (past) {
      await page.locator("#openKakomon").click();
      await page.locator("#kLoad").click();
    } else {
      await page.locator("#subjects .subj").first().click();
    }
    await page.locator("#startBtn").click();
    await page.locator("#choices .choice").first().click();
    await page.locator("#answerBtn").click();
    await expect(page.locator("#explain .verdict")).toBeVisible();
    await expect(page.getByRole("link", { name: "スタディしけん" })).toHaveAttribute("href", "/");
  });
}
