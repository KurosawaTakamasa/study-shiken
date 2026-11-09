/*
  ================================================================
  料金ページ（M4）の通し確認（sandbox のバックエンドと、Stripe のテストモードが必要）
  ================================================================
    1. ゲスト：プランの説明と「ログインして申し込む」が出る
    2. 無料会員：「申し込む」を押すと、ページの中に Stripe の支払いフォーム（iframe）が表示される
       （サーバーの createCheckoutSession が、埋め込みフォームの準備に成功している）
    3. 有料会員でない人への案内（1問ずつモード）から、料金ページへ進める

  実際のカード番号の入力と支払いは、Stripe のフォームの中（別のサイトの画面）なので、ここでは行いません。
  支払いのあとの権利の反映は、tests/integration/billing.test.ts と、開発者の手での購入で確かめています。
*/
import { expect, test } from "@playwright/test";

import { ensureTestUser, setPremium, type TestUser } from "../integration/test-users";

let freeUser: TestUser;

test.beforeAll(async () => {
  freeUser = await ensureTestUser("e2e-pricing");
  await setPremium(freeUser.sub, false);
});

test("ゲスト：プランの説明と、ログインして申し込むボタンが出る", async ({ page }) => {
  await page.goto("/pricing");
  await expect(page.getByTestId("plan-monthly")).toContainText("500円／月");
  await expect(page.getByTestId("plan-pass")).toContainText("1,200円");
  await expect(page.getByTestId("plan-pass")).toContainText("自動更新なし");
  await expect(page.getByRole("link", { name: "ログインして申し込む" }).first()).toBeVisible();
});

test("無料会員：申し込むと、Stripe の支払いフォームが表示される", async ({ page }) => {
  await page.goto("/login?next=/pricing");
  await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(freeUser.email);
  await page.getByLabel("パスワード", { exact: true }).fill(freeUser.password);
  await page.getByRole("button", { name: "サインイン" }).first().click();
  await expect(page).toHaveURL(/\/pricing/);

  await page.getByTestId("plan-monthly").getByRole("button", { name: "申し込む" }).click();
  await expect(page.getByRole("heading", { name: /月額プラン/ })).toBeVisible();
  // Stripe のフォームは iframe（js.stripe.com から読み込まれる別の画面）の中に表示される
  await expect(page.getByTestId("checkout-form").locator("iframe").first()).toBeAttached({ timeout: 30_000 });
  // 準備の失敗のメッセージが出ていない（role="alert" は Next.js がページの移動を知らせるのにも使うので、文で確かめる）
  await expect(page.getByText(/できませんでした|設定（公開鍵）がありません/)).toHaveCount(0);
});

test("1問ずつモードの案内から、料金ページへ進める", async ({ page }) => {
  await page.goto("/login?next=/single");
  await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(freeUser.email);
  await page.getByLabel("パスワード", { exact: true }).fill(freeUser.password);
  await page.getByRole("button", { name: "サインイン" }).first().click();
  await expect(page.getByTestId("single-locked")).toBeVisible();
  await page.getByRole("link", { name: "料金プランを見る" }).click();
  await expect(page).toHaveURL(/\/pricing/);
});
