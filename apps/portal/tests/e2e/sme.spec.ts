import { expect, test } from "@playwright/test";

test("中小企業診断士の練習問題を解く", async ({ page }) => {
  await page.goto("/");
  const link = page.getByTestId("exam-sme").getByRole("link");
  await expect(link).toHaveAttribute("href", "/sme");
  await link.click();
  await page.getByRole("tab", { name: "練習" }).click();
  await expect(page.locator("#subjects .subj")).toHaveCount(7);
  await page.locator("#subjects .subj").first().click();
  await page.locator("#startBtn").click();
  // 採点の前に届いたデータに、正解・解説が入っていないこと（解く前に開発者ツールで見えないこと）も確かめる
  const bodies = (await (await page.request.get("/sme/body/keizai_01.json")).json()) as object[];
  expect(bodies).toHaveLength(50);
  for (const q of bodies) for (const name of ["answer", "explanation", "choice_notes", "lecture", "figure"]) expect(q).not.toHaveProperty(name);
  await page.locator("#choices .choice").first().click();
  await page.locator("#answerBtn").click();
  await expect(page.locator("#explain .verdict")).toBeVisible();
  await expect(page.locator("#choices .choice.right")).toHaveCount(1);
  await expect(page.locator("#explain")).toContainText("結論");
  await expect(page.getByRole("link", { name: "スタディしけん" })).toHaveAttribute("href", "/");
});

test("模擬試験は、本試験に近い問題数をまとめて採点する", async ({ page }) => {
  await page.goto("/sme");
  await expect(page.locator("#mocks a")).toHaveCount(7);
  await page.locator("#mocks a").first().click();
  await page.locator("#startBtn").click();
  await expect(page.locator("#pal button")).toHaveCount(25);
  await page.locator("#choices .choice").first().click();
  await page.locator("#pal button").last().click();
  // 通信に失敗しても、選んだ答えは消えず、もう一度採点できる
  await page.route("**/api/sme/grade", (r) => r.abort(), { times: 1 });
  await page.locator("#gradeBtn").click();
  await expect(page.locator("#explain")).toContainText("採点できませんでした");
  await page.locator("#gradeBtn").click();
  await expect(page.locator("#result")).toBeVisible();
  await expect(page.locator("#result")).toContainText("1問中");
  // 見返しでは、答えた問題にも、答えていない問題にも、解説が出る
  await page.locator("#reviewBtn").click();
  await expect(page.locator("#explain .verdict")).toContainText("正解は");
  await page.locator("#nextBtn").click();
  await expect(page.locator("#explain .verdict")).toContainText("未回答");
});

test("過去問は載せていない（年度別のページはトップへ送り、データも返さない）", async ({ page, request }) => {
  for (const year of ["2026", "2023r"]) {
    await page.goto("/sme/" + year);
    await expect(page).toHaveURL(/\/sme$/);
  }
  for (const url of ["/sme/data/kakomon/2026_zaimu.json", "/api/sme/questions?subject=kakomon"]) {
    expect((await request.get(url)).status(), url).toBe(404);
  }
});

test("記事の一覧から記事を開き、前の住所の # も使える", async ({ page }) => {
  await page.goto("/sme/articles");
  await expect(page.locator("#past")).toBeVisible();
  await page.getByRole("link", { name: /合格率と、科目別の難しさ/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("合格率");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("科目ページから第1回を開き、限定ファイルはゲストに返さない", async ({
  page,
  request,
}) => {
  await page.goto("/sme/zaimu");
  await page.getByRole("link", { name: "財務・会計の練習を始める" }).click();
  await expect(page.locator("#setupNote")).toContainText("50問を収録");
  expect((await request.get("/sme/body/zaimu_02.json")).status()).toBe(404);
  expect((await request.get("/sme/data/zaimu_01.json")).status()).toBe(404); // 正解が入っていた、前の住所
  expect((await request.get("/api/sme/questions?subject=zaimu")).status()).toBe(401);
  expect((await request.post("/api/sme/grade", { data: { answers: [{ id: "zaimu-051", choice: 0 }] } })).status()).toBe(401);
});

test("ログイン時の解答を保存し、再訪時に復元する", async ({ page }) => {
  const account = "test-user";
  const results: { questionId: string; c: number; w: number; last: number }[] =
    [];
  await page.route("**/api/auth/get-session", (r) =>
    r.fulfill({ json: { user: { id: account } } }),
  );
  await page.route("**/api/sme/questions?*", (r) => r.fulfill({ json: [] }));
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
  // 画面の幅が変わる（スマホの回転など）と共通の表示スクリプトがクラスを付け直す。そのあともログイン後の形のままか確かめる
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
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

test("他試験と共通のトップで、3つの出題モードを選べる", async ({ page }) => {
  await page.goto("/sme");
  await expect(page.locator(".hero-panel h1")).toContainText("中小企業診断士");
  await expect(page.getByRole("tab")).toHaveCount(3);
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
  await page.goto("/sme/study?subject=keiei&mock=1");
  await expect(page.locator("#num")).toHaveValue("40");
  await expect(page.locator("input[name=smode][value=all]")).toBeChecked();
});

test("履歴を待たずに会員分を1回で取得し、500問を表示する", async ({ page }) => {
  const { readFileSync } = await import("node:fs");
  const parts = Array.from({ length: 9 }, (_, i) => i).flatMap((i) =>
    JSON.parse(readFileSync("content/sme/zaimu_" + String(i + 2).padStart(2, "0") + ".json", "utf8")),
  );
  const urls: string[] = [];
  let release!: () => void;
  const questionsRequested = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/auth/get-session", r => r.fulfill({ json: { user: { id: "test" } } }));
  await page.route("**/api/v1/getSmeHistory", async r => {
    await questionsRequested;
    await r.fulfill({ json: { account: "test", results: [] } });
  });
  await page.route("**/api/sme/questions?*", r => {
    urls.push(new URL(r.request().url()).search);
    release();
    return r.fulfill({ json: parts });
  });
  await page.goto("/sme/study?subject=zaimu");
  await expect(page.locator("#setupNote")).toContainText("500問を収録");
  expect(urls).toEqual(["?subject=zaimu"]);
});

test("練習の画面は、更新前の古いものをブラウザに使わせない", async ({ request }) => {
  const res = await request.get("/sme/study?subject=joho");
  expect(res.status()).toBe(200);
  // stale-while-revalidate が付くと、Safari が古い画面を先に出し、なくなった問題ファイルを読みに行ってしまう
  expect(res.headers()["cache-control"]).toBe("no-cache");
});

test("科目のページから論点の記事を開き、同じ科目の練習へ進める", async ({ page }) => {
  await page.goto("/sme/zaimu");
  await page.locator('a[href="/sme/articles/cvp"]').click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("損益分岐点");
  await expect(page.getByRole("link", { name: "財務・会計の練習を始める" })).toHaveAttribute("href", "/sme/study?subject=zaimu");
});
