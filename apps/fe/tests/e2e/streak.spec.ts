/*
  ================================================================
  連続学習日数（M11）の通し確認（ログインのテストは sandbox のバックエンドが必要）
  ================================================================
  docs/spec/03-features.md 6章を、本物のブラウザで確かめます。
    1. ゲスト：トップページに「ログインすると記録できます」の案内が出る
    2. ログインした利用者：まだ解いていなければ「今日から…」が出る →
       案内のリンクから今日のおすすめ問題（/daily）で1問解く → トップページに「1日連続」「記録済み」、マイページに「最長記録：1日」が出る
    3. スマホ幅（375px）で、トップページが横にはみ出さない

  毎回「まだ一度も解いていない」状態から始めるため、テストの前に、この利用者の UserStats を消します。
  テスト用の利用者は、sandbox の Cognito に管理者の操作で作ります（tests/integration/test-users.ts）。
*/
import { DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { expect, test, type Page } from "@playwright/test";

import { adminDdb, ensureTestUser, sandboxTables, type TestUser } from "../integration/test-users";

/** ログインして問題を解く利用者 */
let member: TestUser;

test.beforeAll(async () => {
  member = await ensureTestUser("e2e-streak-member");
});

/** この利用者の連続日数の記録（UserStats）を消して、まだ一度も解いていない状態にする */
async function resetStats(sub: string) {
  const { ddb } = adminDdb();
  const table = sandboxTables(["UserStats"]).UserStats;
  await ddb.send(new DeleteCommand({ TableName: table, Key: { id: sub } }));
}

/** ログイン画面から、指定した利用者でログインし、戻り先に移動するまで待つ（mypage.spec.ts と同じ手順） */
async function login(page: Page, user: TestUser, next: string) {
  await page.goto(`/login?next=${next}`);
  await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(user.email);
  await page.getByLabel("パスワード", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "サインイン" }).first().click();
  // ログインできたかは、ヘッダーのログイン状態の印（data-auth）で確かめる。スマホ幅（640px 未満）では
  // ログアウトのボタンが「メニュー」の中に隠れていて見えないため（2026-11-29 スマホのデザイン）
  await expect(page.getByRole("banner")).toHaveAttribute("data-auth", "authenticated");
}

test("ゲスト：トップページに、ログインすると記録できるという案内が出る", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("study-streak")).toContainText("ログインすると");
});

test("ログインした利用者：1問解くと、トップページとマイページに「1日連続」が出る", async ({ page }) => {
  await resetStats(member.sub);
  await login(page, member, "/");

  // まだ解いていないので「今日から…」の案内
  await page.goto("/");
  await expect(page.getByTestId("study-streak")).toContainText("今日から連続学習を始めましょう");

  /*
    案内のリンクから、今日のおすすめ問題（/daily）で1問解く（2026-11-22 にリンク先を /single から /daily に変えた）。
    /daily のログインした人の採点は submitSingle なので、1問ずつモードと同じく連続日数が記録される
  */
  await page.getByTestId("study-streak").getByRole("link", { name: "今日のおすすめ問題を解く" }).click();
  await expect(page).toHaveURL(/\/daily$/);
  await page.getByRole("button", { name: "ア", exact: true }).click();
  await page.getByRole("button", { name: "解答する" }).click();
  await expect(page.getByTestId("single-verdict")).toContainText(/正解です|不正解です/);

  // トップページ：1日連続、今日は記録済み
  await page.goto("/");
  await expect(page.getByTestId("study-streak-days")).toHaveText("1");
  await expect(page.getByTestId("study-streak")).toContainText("今日の学習は記録済みです");

  // マイページ：最長記録も出る
  await page.goto("/mypage");
  await expect(page.getByTestId("study-streak-days")).toHaveText("1");
  await expect(page.getByTestId("study-streak-longest")).toHaveText("最長記録：1日");
});

test.describe("スマホ幅", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("トップページの連続日数の欄が、横にはみ出さない", async ({ page }) => {
    await login(page, member, "/");
    await page.goto("/");
    // 「読み込んでいます…」のあいだではなく、日数が出てから確かめる（上のテストで1問解いているので1日以上）
    await expect(page.getByTestId("study-streak-days")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    await page.screenshot({ path: "test-results/streak-top-375.png", fullPage: false });
  });
});
