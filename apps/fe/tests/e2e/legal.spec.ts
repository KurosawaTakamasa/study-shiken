/*
  ================================================================
  利用規約とログイン画面の、法務に関わる表示の確認（M6）
  ================================================================
  docs/spec/07-legal.md の規約まわりの表示を確かめます。
    1. 利用規約（/legal/terms）の第3条（料金）に「無料で利用できる」と書かれ、改定日が出ている。
       有料プランのころの「解約と返金」の条はない
       （2026-11-16 に有料プランをやめ、料金ページ /pricing と特定商取引法に基づく表記のページはなくしました）
    2. ログイン画面の新規登録のタブに、「利用規約とプライバシーポリシーに同意します」のチェックボックスがあり、
       チェックしないと「利用規約とプライバシーポリシーへの同意が必要です」と出て、「アカウントを作る」を押せない。
       チェックすると押せるようになる（同意は必須。07-legal.md 4章）

  ゲストのままで確かめられるので、テスト用の利用者は使いません。
*/
import { expect, test } from "@playwright/test";

test("利用規約：第3条（料金）に無料で使えることが書かれ、解約・返金の条はない", async ({ page }) => {
  await page.goto("/legal/terms");
  await expect(page.getByRole("heading", { level: 1, name: "利用規約" })).toBeVisible();
  // 改定日が出ている（有料プランをやめたときに規約を改めたため。いつ変わったかを利用者が確かめられるように）
  await expect(page.getByText(/改定日：/)).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "第3条（料金）" })).toBeVisible();
  await expect(page.getByText("本サービスは、無料で利用できます。", { exact: false })).toBeVisible();
  // 有料プランのころの「解約と返金」の条は、もうない
  await expect(page.getByRole("heading", { name: /解約と返金/ })).toHaveCount(0);
});

test("利用規約とプライバシーポリシーは、スタディしけんのすべてのサイト（基本情報・AWS AI など）が対象", async ({ page }) => {
  // 2026-11-29 に、すべてのアプリで共通の文書にした（shared/brand.ts の LEGAL_SCOPE）
  for (const path of ["/legal/terms", "/legal/privacy"]) {
    await page.goto(path);
    await expect(page.getByText(/aif\.study-shiken\.com/).first()).toBeVisible();
    await expect(page.getByText(/fe\.study-shiken\.com/).first()).toBeVisible();
  }
  await page.goto("/legal/privacy");
  await expect(page.getByRole("heading", { level: 2, name: "3. 本サービスのサイトの間での取扱い" })).toBeVisible();
});

test("ログイン画面：新規登録には、利用規約とプライバシーポリシーへの同意のチェックが必要", async ({ page }) => {
  await page.goto("/login");
  /*
    新規登録のタブの名前は、Amplify UI の日本語の訳（"Create Account" → 「アカウントを作る」）。
    訳を変えても動くよう、「新規登録」も受け付ける。
  */
  await page.getByRole("tab", { name: /アカウントを作|新規登録/ }).click();

  // 同意のチェックボックスがあり、最初はチェックされていない（自分でチェックしてはじめて同意したことになるため）
  const consent = page.getByLabel("利用規約とプライバシーポリシーに同意します");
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
