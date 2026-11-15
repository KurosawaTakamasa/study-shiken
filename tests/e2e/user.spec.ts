/*
  ================================================================
  ログインユーザーの通し確認（M2。sandbox のバックエンドが必要）
  ================================================================
  ログイン → 無料セットを開始 → 解答 → 再読み込みしても解答がサーバーから戻る → 提出 → /result/<受験ID>
  → ログアウト、の流れを確かめます。

  テスト用の利用者は、sandbox の Cognito に管理者の操作で作ります（tests/integration/test-users.ts）。
  登録画面での「確認コードの入力」は、メールを受け取れないので自動テストでは確かめず、開発者が手で確認します。
*/
import { expect, test } from "@playwright/test";

import { ensureTestUser, setPremium, type TestUser } from "../integration/test-users";

let user: TestUser;

test.beforeAll(async () => {
  user = await ensureTestUser("e2e");
  await setPremium(user.sub, false); // 無料会員
});

test("ログインして解き、途中保存から再開して提出すると、結果が記録される", async ({ page }) => {
  page.on("dialog", (d) => d.accept()); // ページ離脱の確認などは自動で OK にする

  // ログイン（Amplify UI の Authenticator）
  await page.goto("/login?next=/sets/mock-01");
  await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(user.email);
  await page.getByLabel("パスワード", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "サインイン" }).first().click();

  // 戻り先（開始画面）に移動し、ヘッダーがログイン中の形（マイページとログアウト）になる
  // （「ログイン中」の文字は、2026-11-15 にヘッダーから外した。Header.tsx の説明を参照）
  await expect(page).toHaveURL(/\/sets\/mock-01/);
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();

  // 有料セットは、無料会員には開始できない（サーバーが断る）
  // ここでは無料セットを開始する
  await page.getByRole("button", { name: /開始する|最初から始める/ }).click();
  await expect(page).toHaveURL(/\/exam\//);
  await expect(page.getByTestId("timer")).toBeVisible();

  // 問1 にウを選ぶ → サーバーに途中保存される
  await page.getByRole("button", { name: "ウ", exact: true }).click();
  await expect(page.getByRole("button", { name: "ウ", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(2000); // 途中保存の通信が終わるのを待つ

  // 再読み込みしても、サーバーから解答が戻る
  await page.reload();
  await expect(page.getByRole("button", { name: "ウ", exact: true })).toHaveAttribute("aria-pressed", "true");

  // 提出 → /result/<受験ID>
  await page.getByRole("button", { name: "解答終了" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "提出する" }).click();
  await expect(page).toHaveURL(/\/result\/[0-9a-f-]{36}$/);
  await expect(page.getByTestId("expl-1")).toContainText("あなたの解答：ウ");

  // 別のタブで開いても、サーバーの記録から見直せる（M9：getReview。無料セットなので解説まで出る）
  const page2 = await page.context().newPage();
  await page2.goto(page.url());
  await expect(page2.getByTestId("expl-1")).toContainText("あなたの解答：ウ");
  await page2.close();

  // ログアウト
  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page.getByRole("link", { name: "ログイン・新規登録" })).toBeVisible();
});
