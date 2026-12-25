import { expect, test } from "@playwright/test";

for (const past of [false, true]) {
  test(`中小企業診断士の${past ? "過去問" : "練習問題"}を解く`, async ({
    page,
  }) => {
    await page.goto("/");
    const link = page.getByTestId("exam-sme").getByRole("link");
    await expect(link).toHaveAttribute("href", "/sme");
    await link.click();
    await expect(page.locator("#subjects .subj")).toHaveCount(7);
    if (past) {
      await page.locator("#openKakomon").click();
      await page.locator("#kLoad").click();
    } else {
      await page.getByRole("tab", { name: "練習" }).click();
      await page.locator("#subjects .subj").first().click();
    }
    await page.locator("#startBtn").click();
    await page.locator("#choices .choice").first().click();
    await page.locator("#answerBtn").click();
    await expect(page.locator("#explain .verdict")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "スタディしけん" }),
    ).toHaveAttribute("href", "/");
  });
}

test("科目ページから第1回を開き、限定ファイルはゲストに返さない", async ({
  page,
  request,
}) => {
  await page.goto("/sme/zaimu");
  await page.getByRole("link", { name: "財務・会計の練習を始める" }).click();
  await expect(page.locator("#setupNote")).toContainText("50問を収録");
  for (const file of ["zaimu_02.json", "kakomon/2025_zaimu.json"]) {
    expect((await request.get("/sme/data/" + file)).status()).toBe(404);
    expect((await request.get("/api/sme?file=" + file)).status()).toBe(401);
  }
});

test("再試験の科目選択を引き継ぎ、ログインを案内する", async ({ page }) => {
  await page.goto("/sme/2023r");
  await page.getByRole("link", { name: "財務・会計を解く →" }).click();
  await expect(page.locator("input[name=kyear]:checked")).toHaveValue("2023r");
  await expect(page.locator("input[name=ksub]:checked")).toHaveValue("zaimu");
  await page.locator("#kLoad").click();
  await expect(page.locator(".memberLogin")).toBeVisible();
});

test("ログイン時の解答を保存し、再訪時に復元する", async ({ page }) => {
  const account = "test-user";
  const results: { questionId: string; c: number; w: number; last: number }[] =
    [];
  await page.route("**/api/auth/get-session", (r) =>
    r.fulfill({ json: { user: { id: account } } }),
  );
  await page.route("**/api/sme?*", (r) => r.fulfill({ json: [] }));
  await page.route("**/api/v1/getSmeHistory", (r) =>
    r.fulfill({ json: { account, results } }),
  );
  await page.route("**/api/v1/saveSmeHistory", (r) => {
    const body = r.request().postDataJSON();
    expect(body.account).toBe(account);
    const { q, ok } = body.events[0];
    results.push({ questionId: q, c: +ok, w: +!ok, last: +ok });
    return r.fulfill({ json: { saved: 1 } });
  });
  await page.goto("/sme");
  await page.getByRole("tab", { name: "練習" }).click();
  await page.locator("#subjects .subj").first().click();
  await page.locator("#startBtn").click();
  await page.locator("#choices .choice").first().click();
  await page.locator("#answerBtn").click();
  await expect.poll(() => results.length).toBe(1);
  await page.goto("/sme");
  await expect(page.getByText("おかえりなさい")).toBeVisible();
  await expect(page.locator("#daily")).toBeVisible();
  await expect(page.locator(".hero-guest-only").first()).toBeHidden();
  await expect(page.getByTestId("other-exams")).toBeAttached();
  expect(
    await page.evaluate(
      () =>
        document.querySelector(".home-panel-slot")!.getBoundingClientRect()
          .top <
        document.querySelector(".hero-panel")!.getBoundingClientRect().top,
    ),
  ).toBe(true);
  await expect(page.locator("#stats b").nth(1)).toHaveText("1");
});

test("他試験と共通のトップから年度別の過去問を選べる", async ({ page }) => {
  await page.goto("/sme");
  await expect(page.locator(".hero-panel h1")).toContainText("中小企業診断士");
  await expect(page.getByRole("tab")).toHaveCount(3);
  await expect(page.locator("#years").getByRole("link")).toHaveCount(21);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("1問ずつと模擬試験の設定を切り替える", async ({ page }) => {
  await page.goto("/sme#single");
  await page.locator("#singles a").first().click({ timeout: 5000 });
  await expect(page.locator("#choices")).toBeVisible();
  await page.goto("/sme/study?year=2026&mock=1");
  await page.locator("#kLoad").click();
  await expect(page.locator("input[name=smode][value=all]")).toBeChecked();
});
