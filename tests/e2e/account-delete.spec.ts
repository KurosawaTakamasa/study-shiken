/*
  ================================================================
  退会（M6）の通し確認（sandbox のバックエンドが必要）
  ================================================================
  docs/spec/03-features.md の退会の流れを、本物のブラウザで確かめます。
    ログイン → マイページ → 「退会の手続きへ」→ 確認画面
    → チェックを入れるまで「退会する」は押せない → チェックして押す
    → /account-deleted（「退会しました」）に移動
    → このブラウザの "kamokub:" で始まる保存データ（localStorage・sessionStorage）が消えている
    → ヘッダーがログアウトした状態になる
    → 同じメールアドレスとパスワードでは、もうログインできない（Cognito から利用者が消えている）

  ■ 使い捨ての利用者を使う理由
    退会すると利用者そのものが消えます。ほかのテストと共有している利用者（e2e・e2e-a11y など）を
    退会させると、そのテストが動かなくなるので、このテストでは毎回新しい利用者を作ります
    （tests/integration/test-users.ts の createDisposableUser。統合テストの退会のテストと同じ関数）。
    テストが途中で失敗しても利用者が残らないよう、afterAll（＝ このファイルのテストがすべて終わったあと、
    成功・失敗にかかわらず必ず動く処理）で消します。
*/
import { expect, test, type Page } from "@playwright/test";

import {
  cognitoUserExists,
  createDisposableUser,
  deleteDisposableUser,
  type DisposableUser,
  type TestUser,
} from "../integration/test-users";

let user: DisposableUser | undefined;

test.beforeAll(async () => {
  user = await createDisposableUser("e2e-delete");
});

test.afterAll(async () => {
  // 退会がうまくいっていれば、もう消えているので何もしない。途中で失敗したときは、ここで消す
  if (user) await deleteDisposableUser(user);
});

/** ログイン画面で、メールアドレスとパスワードを入れて「サインイン」を押す（成功したかは呼び出し側で確かめる） */
async function submitLogin(page: Page, u: TestUser, next: string) {
  await page.goto(`/login?next=${next}`);
  await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(u.email);
  await page.getByLabel("パスワード", { exact: true }).fill(u.password);
  // 「サインイン」はタブとボタンの両方にあるので、.first() でボタン（フォームの中のもの）を押す（ほかのテストと同じ）
  await page.getByRole("button", { name: "サインイン" }).first().click();
}

/** このブラウザの localStorage・sessionStorage にある、"kamokub:" で始まるキーの一覧 */
async function kamokubStorageKeys(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const keys: string[] = [];
    for (const storage of [window.localStorage, window.sessionStorage]) {
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key?.startsWith("kamokub:")) keys.push(key);
      }
    }
    return keys;
  });
}

test("退会すると、ログアウトして、このブラウザの保存データと Cognito の利用者が消える", async ({ page }) => {
  // ログイン（Cognito）・退会（Lambda）・ログインの失敗の確認があるので、制限時間を長めにする
  test.setTimeout(150_000);
  page.on("dialog", (d) => d.accept()); // ページ離脱の確認などは自動で OK にする
  if (!user) throw new Error("使い捨ての利用者を作れませんでした");

  // 1. ログインして、マイページを開く
  await submitLogin(page, user, "/mypage");
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
  await expect(page).toHaveURL(/^[^?]*\/mypage/);

  /*
    退会で「このブラウザの保存データが消える」ことを確かめるため、先に "kamokub:" のデータを入れておく。
    中身は何でもよい（キーの名前が "kamokub:" で始まっていれば、消す対象になる約束）。
  */
  await page.evaluate(() => {
    window.localStorage.setItem("kamokub:e2e-delete-check", "1");
    window.sessionStorage.setItem("kamokub:e2e-delete-check", "1");
  });
  expect(await kamokubStorageKeys(page)).not.toEqual([]);

  // 2. マイページの一番下の「退会の手続きへ」から、確認画面へ進む
  await page.getByRole("link", { name: "退会の手続きへ" }).click();
  await expect(page).toHaveURL(/\/mypage\/delete$/);
  await expect(page.getByRole("heading", { level: 1, name: "退会の手続き" })).toBeVisible();
  /*
    注意は「学習の記録がすべて消え、元に戻せない」の1つだけ。
    2026-11-16 に有料プランをやめたので、以前あった月額プラン・3か月パックについての注意は出ない
  */
  await expect(page.getByText("学習の記録はすべて削除され、元に戻せません")).toBeVisible();
  /*
    locator("main") にしないのは、Next.js が先読みした別のページの <main> も（隠れた形で）ページに入っていることがあり、
    「main が3つある」というエラーになるため。body 全体に、その言葉がないことを確かめる
  */
  await expect(page.locator("body")).not.toContainText(/月額プラン|3か月パック/);

  // 3. 「上の内容を理解しました」にチェックを入れるまで、「退会する」は押せない（うっかり押してしまわないため）
  const deleteButton = page.getByRole("button", { name: "退会する", exact: true });
  await expect(deleteButton).toBeDisabled();
  await page.getByLabel("上の内容を理解しました").check();
  await expect(deleteButton).toBeEnabled();

  // 4. 退会する → サーバー（deleteAccount）が利用者を消し、ログアウトして /account-deleted へ移動する
  await deleteButton.click();
  await expect(page).toHaveURL(/\/account-deleted$/);
  await expect(page.getByRole("heading", { level: 1, name: "退会しました" })).toBeVisible();

  // 5. このブラウザの "kamokub:" で始まる保存データが残っていない
  expect(await kamokubStorageKeys(page)).toEqual([]);

  // 6. ヘッダーがログアウトした状態（「ログイン・新規登録」が出て、「ログアウト」が出ない）
  await expect(page.getByRole("link", { name: "ログイン・新規登録" })).toBeVisible();
  await expect(page.getByRole("button", { name: "ログアウト" })).toHaveCount(0);

  // 7. 同じメールアドレスとパスワードでは、もうログインできない
  await submitLogin(page, user, "/mypage");
  /*
    Cognito の設定によって、「ユーザーが存在しません」か「ユーザー名かパスワードが異なります」のどちらかが出る
    （利用者がいるかどうかを他人に知られないよう、後者に統一する設定がある）。どちらでもよいので、両方を受け付ける。
  */
  await expect(page.getByText(/ユーザーが存在しません|ユーザー名かパスワードが異なります/)).toBeVisible();
  await expect(page.getByRole("button", { name: "ログアウト" })).toHaveCount(0);

  // 画面だけでなく、Cognito（サーバー側）からも利用者が消えていることを、管理者の操作で確かめる
  expect(await cognitoUserExists(user.username)).toBe(false);
});
