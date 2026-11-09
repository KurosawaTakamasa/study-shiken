/*
  ================================================================
  3つの出題モード（M3）の通し確認（sandbox のバックエンドが必要）
  ================================================================
    1. 模擬試験・練習の一覧：無料／有料の表示、前回の得点、開始画面へのリンク
    2. 1問ずつモード（ゲスト）：ログインの案内だけが出る
    3. 1問ずつモード（無料会員）：有料会員向けの案内が出る（判定はサーバー）
    4. 1問ずつモード（有料会員）：分野・難易度で絞り込み、解答すると正誤と解説が出て、次の問題へ進める
    5. スマホ幅（375px）で、一覧と1問ずつモードが横にはみ出さない

  テスト用の利用者は、sandbox の Cognito に管理者の操作で作ります（tests/integration/test-users.ts）。
*/
import { expect, test, type Page } from "@playwright/test";

import { ensureTestUser, setPremium, type TestUser } from "../integration/test-users";

let freeUser: TestUser;
let premiumUser: TestUser;

test.beforeAll(async () => {
  [freeUser, premiumUser] = await Promise.all([ensureTestUser("e2e-free"), ensureTestUser("e2e-premium")]);
  await Promise.all([setPremium(freeUser.sub, false), setPremium(premiumUser.sub, true)]);
});

/** ログイン画面から、指定した利用者でログインし、戻り先に移動するまで待つ */
async function login(page: Page, user: TestUser, next: string) {
  await page.goto(`/login?next=${next}`);
  await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(user.email);
  await page.getByLabel("パスワード", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "サインイン" }).first().click();
  await expect(page).toHaveURL(new RegExp(next));
  // スマホ幅では「ログイン中」の文字を出さないので（M9）、ログアウトのボタンでログインを確かめる
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
}

/** 横にはみ出していない（横スクロールが出ていない）こと */
async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
}

test("模擬試験と練習の一覧：無料は第1回（練習は第1〜3回）だけで、開始画面に進める", async ({ page }) => {
  await page.goto("/mock");
  await expect(page.getByRole("heading", { name: "模擬試験" })).toBeVisible();
  await expect(page.locator('[data-set-id="mock-01"]')).toContainText("無料");
  await expect(page.locator('[data-set-id="mock-02"]')).toContainText("🔒 有料");
  await expect(page.locator('[data-set-id="mock-01"]')).toContainText("20問・100分");

  await page.goto("/practice");
  await expect(page.locator('[data-set-id="practice-03"]')).toContainText("無料");
  await expect(page.locator('[data-set-id="practice-04"]')).toContainText("🔒 有料");
  await expect(page.locator('[data-set-id="practice-01"]')).toContainText("5問・時間制限なし");
  await expect(page.locator('[data-set-id="practice-01"]')).toContainText("前回：");

  await page.locator('[data-set-id="practice-02"]').click();
  await expect(page.getByRole("heading", { name: "練習 第2回" })).toBeVisible();
  await expect(page.getByLabel("試験時間")).toHaveValue("standard");
  await expect(page.getByRole("option", { name: "標準（制限なし）" })).toBeAttached();
});

test("1問ずつ（ゲスト）：ログインの案内が出る", async ({ page }) => {
  await page.goto("/single");
  await expect(page.getByTestId("single-login")).toBeVisible();
});

test("1問ずつ（無料会員）：有料会員向けの案内が出る", async ({ page }) => {
  await login(page, freeUser, "/single");
  await expect(page.getByTestId("single-locked")).toBeVisible();
});

test("1問ずつ（有料会員）：絞り込んで解答すると、正誤と解説が出て、次の問題へ進める", async ({ page }) => {
  await login(page, premiumUser, "/single");
  await expect(page.getByTestId("single-overview")).toContainText("全部で");

  // 分野「情報セキュリティ」・難易度「基礎」で絞り込む
  await page.getByLabel("分野", { exact: true }).selectOption({ label: "情報セキュリティ" });
  await page.getByLabel("難易度", { exact: true }).selectOption({ label: "基礎" });
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page.getByTestId("single-overview")).toContainText("条件に合う問題");
  await expect(page.getByText("情報セキュリティ・基礎")).toBeVisible();

  // 解答する前は、正解・解説（出題のねらい）は出ていない
  await expect(page.getByText("出題のねらい")).toHaveCount(0);
  const firstId = await page.locator("[data-question-id]").getAttribute("data-question-id");

  await page.getByRole("button", { name: "ア", exact: true }).click();
  await page.getByRole("button", { name: "解答する" }).click();
  await expect(page.getByTestId("single-verdict")).toContainText(/正解です|不正解です/);
  await expect(page.getByText("出題のねらい")).toBeVisible();
  await expect(page.getByTestId("single-score")).toContainText("/ 1 問 正解");

  // 次の問題へ
  await page.getByRole("button", { name: "次の問題へ" }).click();
  await expect(page.getByRole("button", { name: "解答する" })).toBeVisible();
  const secondId = await page.locator("[data-question-id]").getAttribute("data-question-id");
  expect(secondId).not.toBe(firstId);

  // 解き直しのタブに切り替えられる
  await page.getByRole("tab", { name: "間違えた問題を解き直す" }).click();
  await page.getByRole("button", { name: "解き直しを始める" }).click();
  await expect(page.getByTestId("single-overview")).toContainText("解き直す問題");
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 740 } });

  test("一覧と1問ずつモードが、横にはみ出さない", async ({ page }) => {
    await page.goto("/practice");
    await expect(page.locator('[data-set-id="practice-01"]')).toBeVisible();
    await expectNoOverflow(page);

    await login(page, premiumUser, "/single");
    await page.getByRole("button", { name: "開始する" }).click();
    await expect(page.getByRole("button", { name: "解答する" })).toBeVisible();
    await expectNoOverflow(page);
  });
});
