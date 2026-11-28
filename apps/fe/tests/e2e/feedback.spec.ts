/*
  ================================================================
  誤り報告と評価（M10）の通し確認（sandbox のバックエンドが必要）
  ================================================================
    1. ゲストの結果画面：解説の下に「ログインすると、評価と報告ができます」の案内と、ログインの画面への
       リンクだけが出る（星や報告のボタンは出ない）
    2. ログインした利用者（1問ずつモード）：解説の下で星をつけられ、つけ直すと上書きされる。
       報告のフォームが開き、文字数が数えられ、「やめる」で閉じる
    3. 管理画面：管理者でない人には「管理者だけが使えます」と出る

  報告を実際に送ると、sandbox の管理者のメールに通知が届き、連続投稿の制限にも数えられるので、
  2026-11-16 に有料プランをやめたので、ログインした人ならだれでも評価・報告ができます（有料会員かどうかは見ない）。

  E2E では送らずにフォームの動きまでを確かめます（送ったときの動きは tests/integration/feedback.test.ts）。
  テスト用の利用者は、sandbox の Cognito に管理者の操作で作ります（tests/integration/test-users.ts）。
*/
import { expect, test, type Page } from "@playwright/test";

import { ensureTestUser, type TestUser } from "../integration/test-users";

/** ログインした利用者（評価・報告のフォームを使う人。管理者ではない） */
let member: TestUser;

test.beforeAll(async () => {
  member = await ensureTestUser("e2e-feedback");
});

/** ログイン画面から、指定した利用者でログインし、戻り先に移動するまで待つ（modes.spec.ts と同じ） */
async function login(page: Page, user: TestUser, next: string) {
  await page.goto(`/login?next=${next}`);
  await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(user.email);
  await page.getByLabel("パスワード", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "サインイン" }).first().click();
  await expect(page).toHaveURL(new RegExp(next));
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
}

test("ゲストの結果画面：解説の下に、ログインの案内だけが出る", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await page.goto("/sets/practice-01");
  await page.getByRole("button", { name: "開始する" }).click();
  await page.getByRole("button", { name: "解答終了" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "提出する" }).click();
  await expect(page).toHaveURL(/\/result\/guest/);

  const first = page.getByTestId("expl-1");
  await expect(first).toContainText("ログインすると、この問題の評価と誤りの報告ができます。");
  await expect(first.getByRole("link", { name: "ログイン・新規登録" })).toHaveAttribute("href", "/login");
  // ゲストには、星の評価も報告のボタンも出ない（送ってもサーバーが断るので、そもそも出さない）
  await expect(first.getByRole("button", { name: "誤りを報告する" })).toHaveCount(0);
  await expect(first.getByRole("group", { name: "この問題の評価（星1〜5）" })).toHaveCount(0);
});

test("ログインした利用者（1問ずつ）：星をつけ直すと上書きされ、報告のフォームが開いて文字数が数えられる", async ({ page }) => {
  await login(page, member, "/single");
  await page.getByRole("button", { name: "開始する" }).click();
  await page.getByRole("button", { name: "ア", exact: true }).click();
  await page.getByRole("button", { name: "解答する" }).click();
  await expect(page.getByText("出題のねらい")).toBeVisible();

  // 星をつける → つけ直す（表示が新しい星になる）
  const stars = page.getByRole("group", { name: "この問題の評価（星1〜5）" });
  await stars.getByRole("button", { name: "星4" }).click();
  await expect(page.getByText("あなたの評価：星4")).toBeVisible();
  await stars.getByRole("button", { name: "星2" }).click();
  await expect(page.getByText("あなたの評価：星2")).toBeVisible();
  await expect(stars.getByRole("button", { name: "星2" })).toHaveAttribute("aria-pressed", "true");

  // 報告のフォーム：開く → 種類を選ぶ → 文字数が数えられる → やめる
  await page.getByRole("button", { name: "誤りを報告する" }).click();
  const form = page.getByRole("form", { name: "誤りの報告" });
  await form.getByLabel("誤字・脱字").check();
  await form.getByLabel(/コメント/).fill("3行目の「，」が抜けています");
  await expect(form).toContainText("14 / 500文字");
  await form.getByRole("button", { name: "やめる" }).click();
  await expect(page.getByRole("form", { name: "誤りの報告" })).toHaveCount(0);
});

test("管理画面：管理者でない人には「管理者だけが使えます」と出る", async ({ page }) => {
  await login(page, member, "/admin/reports");
  await expect(page.getByText("この画面は管理者だけが使えます")).toBeVisible();
});
