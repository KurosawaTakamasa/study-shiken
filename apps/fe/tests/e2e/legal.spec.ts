/*
  ================================================================
  利用規約とログイン画面の、法務に関わる表示の確認（M6）
  ================================================================
  docs/spec/07-legal.md の規約まわりの表示を確かめます。
    ログイン画面の新規登録のタブに、「利用規約とプライバシーポリシーに同意します」のチェックボックスがあり、
    チェックしないと「利用規約とプライバシーポリシーへの同意が必要です」と出て、「アカウントを作る」を押せない。
    チェックすると押せるようになる（同意は必須。07-legal.md 4章）。リンクは入口のサイトの規約・ポリシーを指す。
  規約・ポリシーの中身の確認は、2026-11-29 に入口のサイトへ移したので、apps/portal/tests/e2e/portal.spec.ts で行います。

  ゲストのままで確かめられるので、テスト用の利用者は使いません。
*/
import { expect, test } from "@playwright/test";

test("ログイン画面：新規登録には、利用規約とプライバシーポリシーへの同意のチェックが必要", async ({ page }) => {
  await page.goto("/login");
  /*
    新規登録のタブの名前は、Amplify UI の日本語の訳（"Create Account" → 「アカウントを作る」）。
    訳を変えても動くよう、「新規登録」も受け付ける。
  */
  await page.getByRole("tab", { name: /アカウントを作|新規登録/ }).click();

  // 同意のチェックボックスがあり、最初はチェックされていない（自分でチェックしてはじめて同意したことになるため）
  const consent = page.getByLabel("利用規約とプライバシーポリシーに同意します");
  // 同意欄のリンクは、入口のサイトの規約・ポリシー（すべてのサイトで共通の文書。2026-11-29）
  const consentBox = page.getByTestId("signup-consent");
  await expect(consentBox.getByRole("link", { name: "利用規約" })).toHaveAttribute("href", "https://study-shiken.com/legal/terms");
  await expect(consentBox.getByRole("link", { name: "プライバシーポリシー" })).toHaveAttribute(
    "href",
    "https://study-shiken.com/legal/privacy",
  );
  await expect(consent).toBeVisible();
  await expect(consent).not.toBeChecked();

  /*
    同意のチェック以外の入力欄は、正しい形の値で埋めておく。
    こうすると、エラーが出たときに「同意していないから」だと分かる（ほかの欄の入力の誤りと区別できる）。
    メールアドレスは example.com（実在しない宛先）にする。チェックをしないので、実際には登録されない
  */
  const password = "Aa1!legal-consent-check";
  await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill("kamokub-test-legal-consent@example.com");
  await page.getByLabel("パスワード", { exact: true }).fill(password);
  await page.getByLabel("パスワードの確認").fill(password);

  /*
    チェックしないままだと、同意が必要という文が出て、「アカウントを作る」のボタンは押せない（disabled）。
    Amplify UI は、入力を確かめる関数（validateCustomSignUp）がエラーを返している間、ボタンを押せなくするため
    （SignUpConsent.tsx）。タブにも同じ名前があるので、ボタン（role: button）を探す。
  */
  const submit = page.getByRole("button", { name: "アカウントを作る" });
  await expect(page.getByText("利用規約とプライバシーポリシーへの同意が必要です")).toBeVisible();
  await expect(submit).toBeDisabled();

  // 登録に進んでいない（確認コードの入力画面に移らず、同意のチェックボックスのある画面のまま）
  await expect(page).toHaveURL(/\/login/);
  await expect(consent).toBeVisible();

  /*
    チェックを入れると、文が消えてボタンを押せるようになる（同意だけが止めていた理由だと確かめる）。
    実際には押さない（example.com の利用者を Cognito に作らないため）。

    Amplify UI のチェックボックスは、本物の入力欄（input）を見えない形で置き、その上に見た目の四角
    （.amplify-checkbox__button）を重ねています。consent.check() は input を直接押そうとして、
    重なった四角に阻まれて止まるので、利用者と同じように、見えている四角を押します。
    リンク（利用規約など）の文字を押すと新しいタブが開いてしまうので、文字の部分は押しません。
  */
  await page.getByTestId("signup-consent").locator(".amplify-checkbox__button").click();
  await expect(consent).toBeChecked();
  await expect(page.getByText("利用規約とプライバシーポリシーへの同意が必要です")).toBeHidden();
  await expect(submit).toBeEnabled();
});
