/*
  ================================================================
  ログインした人の通し確認（AWS AI。MX-7 後半。sandbox のバックエンドが必要）
  ================================================================
  ログイン → ゲストでは解けない回（分野1の練習 第2回）を開始 → 全問に答えて提出 → 「記録に残りました」
  → マイページに受験の履歴と分野別の正答率が出る → ログアウト、の流れを確かめます。

  使うもの：
    - apps/aif/amplify_outputs.json（npm run outputs:sandbox で、基本情報の sandbox のものをコピーしておく）
    - テスト用の利用者（基本情報の tests/integration/test-users.ts で、sandbox の Cognito に管理者の操作で作る。
      基本情報と AWS AI はログインが共通なので、同じ利用者でログインできる）
  sandbox がないときは、このファイルのテストを飛ばします（ゲストのテスト guest.spec.ts だけで確かめられるように）。
*/
import fs from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import { ensureTestUser, type TestUser } from "../../../fe/tests/integration/test-users";

/** sandbox の接続先があるか（なければ飛ばす） */
const hasSandbox = (() => {
  try {
    return JSON.parse(fs.readFileSync("amplify_outputs.json", "utf8")).custom?.backendType === "sandbox";
  } catch {
    return false;
  }
})();
test.skip(!hasSandbox, "apps/aif/amplify_outputs.json（sandbox）がないので飛ばします");

let user: TestUser;
test.beforeAll(async () => {
  user = await ensureTestUser("aif-e2e");
});

/** 今の問題に、決められた数だけ選択肢を選ぶ（guest.spec.ts と同じ） */
async function answerCurrent(page: Page) {
  const note = page.getByTestId("multi-note");
  const need = (await note.count()) > 0 ? Number((await note.textContent())?.match(/（(\d)つ選択）/)?.[1] ?? 1) : 1;
  const choices = page.getByTestId("question").getByRole("button", { pressed: false });
  for (let i = 0; i < need; i++) await choices.first().click();
}

test("ログインして、ゲストでは解けない回を解いて提出すると、記録に残り、マイページに出る", async ({ page }) => {
  // ログイン（Amplify UI の Authenticator。基本情報の user.spec.ts と同じ操作）
  await page.goto("/login?next=%2Fsets%2Faif-p1-02");
  await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(user.email);
  await page.getByLabel("パスワード", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "サインイン" }).first().click();

  // 戻り先（分野1の練習 第2回）に移動し、ヘッダーがログイン中の形になる
  await expect(page).toHaveURL(/\/sets\/aif-p1-02$/);
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
  await expect(page.getByTestId("record-note")).toHaveText("ログイン中です。結果は記録に残ります。");

  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  for (let i = 0; i < 10; i++) {
    await answerCurrent(page);
    if (i < 9) await page.getByRole("button", { name: "次へ" }).click();
  }
  await page.getByRole("button", { name: "提出する", exact: true }).click();
  await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
  await expect(page.getByTestId("result")).toBeVisible();
  await expect(page.getByTestId("save-note")).toContainText("記録に残りました");
  const rate = (await page.getByTestId("score-rate").textContent())!;

  // マイページ：受験の履歴のいちばん上に、今の回と同じ正答率が出る。分野1の正答率も出る
  await page.getByRole("link", { name: "マイページで成績を見る" }).click();
  await expect(page.getByTestId("mypage")).toBeVisible();
  const first = page.getByTestId("history").getByRole("listitem").first();
  await expect(first).toContainText("分野1の練習 第2回");
  await expect(first).toContainText(rate);
  await expect(page.getByText(/分野1：/).first()).toBeVisible();

  // ログアウトすると、マイページはログインの案内になる
  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page.getByRole("link", { name: "ログイン", exact: true })).toBeVisible();
  await page.goto("/mypage");
  await expect(page.getByTestId("mypage-login")).toBeVisible();
});
