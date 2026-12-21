/*
  ================================================================
  利用規約とログイン画面の、法務に関わる表示の確認（M6）
  ================================================================
  docs/spec/07-legal.md の規約まわりの表示を確かめます。
    ログイン画面の新規登録のタブに、「利用規約とプライバシーポリシーに同意します」のチェックボックスがあり、
    チェックしないと「同意のチェックを入れると、ボタンを押せます」と出て、「アカウントを作る」を押せない。
    チェックすると押せるようになる（同意は必須。07-legal.md 4章）。リンクは入口のサイトの規約・ポリシーを指す。
  規約・ポリシーの中身の確認は、2026-11-29 に入口のサイトへ移したので、apps/portal/tests/e2e/portal.spec.ts で行います。

  ゲストのままで確かめられるので、テスト用の利用者は使いません。
*/
import { expect, test } from "@playwright/test";

import { expectedPortalOrigin } from "./helpers/portal-origin";

// 入口のサイトの URL。当てる画面（手元・dev・本番）で変わる（helpers/portal-origin.ts）
const PORTAL = expectedPortalOrigin();

test("ログイン画面：新規登録には、利用規約とプライバシーポリシーへの同意のチェックが必要", async ({ page }) => {
  await page.goto("/fe/login");
  // 新規登録のタブ（共通のログイン画面 AuthScreen。タブは role="tab"）
  await page.getByRole("tab", { name: "新規登録" }).click();

  // 同意のチェックボックスがあり、最初はチェックされていない（自分でチェックしてはじめて同意したことになるため）
  const consent = page.getByLabel("利用規約とプライバシーポリシーに同意します");
  // 同意欄のリンクは、入口のサイトの規約・ポリシー（すべてのサイトで共通の文書。2026-11-29）
  const consentBox = page.getByTestId("signup-consent");
  await expect(consentBox.getByRole("link", { name: "利用規約" })).toHaveAttribute("href", `${PORTAL}/legal/terms`);
  await expect(consentBox.getByRole("link", { name: "プライバシーポリシー" })).toHaveAttribute(
    "href",
    `${PORTAL}/legal/privacy`,
  );
  // リンクは新しいタブで開く（入力中の内容が消えないように）
  await expect(consentBox.getByRole("link", { name: "利用規約" })).toHaveAttribute("target", "_blank");
  await expect(consent).toBeVisible();
  await expect(consent).not.toBeChecked();

  /*
    同意のチェック以外の入力欄は、正しい形の値で埋めておく。
    こうすると、ボタンが押せないのが「同意していないから」だと分かる（ほかの欄の入力の誤りと区別できる）。
    メールアドレスは example.com（実在しない宛先）にする。ボタンを押さないので、実際には登録されない
  */
  const password = "Aa1!legal-consent-check";
  await page.getByLabel("メールアドレス", { exact: true }).fill("kamokub-test-legal-consent@example.com");
  await page.getByLabel("パスワード", { exact: true }).fill(password);
  await page.getByLabel("パスワード（確認）", { exact: true }).fill(password);

  // チェックしないままだと、案内の文が出て、「アカウントを作る」のボタンは押せない（disabled）
  const submit = page.getByRole("button", { name: "アカウントを作る" });
  await expect(page.getByText("同意のチェックを入れると、ボタンを押せます")).toBeVisible();
  await expect(submit).toBeDisabled();

  // 登録に進んでいない（確認コードの入力画面に移らず、同意のチェックボックスのある画面のまま）
  await expect(page).toHaveURL(/\/login/);
  await expect(consent).toBeVisible();

  /*
    チェックを入れると、文が消えてボタンを押せるようになる（同意だけが止めていた理由だと確かめる）。
    実際には押さない（example.com の利用者を作らないため）。
  */
  await consent.check();
  await expect(consent).toBeChecked();
  await expect(page.getByText("同意のチェックを入れると、ボタンを押せます")).toBeHidden();
  await expect(submit).toBeEnabled();
});
