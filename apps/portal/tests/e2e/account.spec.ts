/*
  ================================================================
  アカウントの設定（/mypage/account）の通し確認（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
    1. ゲストには、ログインの案内が出る（sandbox がなくても動く）
    2. ログインした利用者で、パスワードを変える → 新しいパスワードでログインし直せる → 元のパスワードに戻す
       （決まりを満たさない・2回の入力が違う・今のパスワードが違う、のときの文も確かめる）
    3. メールアドレスの変更の流れ：新しいアドレス → 確認コードの入力欄 → まちがったコードの文 → 正しいコードで「変えました」
       sandbox では確認コードのメールを受け取れず、本当に変えるとテスト用の利用者のアドレスが壊れるので、
       Cognito への UpdateUserAttributes・VerifyUserAttribute・GetUser の通信を page.route で横取りして、決まった答えを返します
       （Cognito には届かないので、テスト用の利用者のアドレスは変わらない）。
    どのテストでも、パスワードや確認コードが URL に出ていないことを確かめます。

  使うもの：apps/portal/amplify_outputs.json（sandbox）と、テスト用の利用者。
  利用者は user.spec.ts と同じ ensureTestUser で作りますが、名前は「portal-password」にしています。
  パスワードを変えるテストなので、ほかの E2E（aif-e2e を使う）と同じ利用者だと、同時に動いたときにログインできなくなるためです。
  それでも、パスワードを変えるので、ほかのテストと同時には動かさないでください（このファイルの中も1つずつ順に動かす）。
*/
import fs from "node:fs";

import { expect, test, type Page, type Request } from "@playwright/test";

import { ensureTestUser, type TestUser } from "../../../fe/tests/integration/test-users";

/** sandbox の接続先（なければ null。null ならログインが要るテストを飛ばす） */
const outputs = (() => {
  try {
    const o = JSON.parse(fs.readFileSync("amplify_outputs.json", "utf8"));
    return o.custom?.backendType === "sandbox" ? (o as { auth: { aws_region: string } }) : null;
  } catch {
    return null;
  }
})();

// パスワードを変えるので、このファイルのテストは1つずつ順に動かす
test.describe.configure({ mode: "serial" });

/**
 * 画面が出した通信の URL をすべて記録する（あとで、パスワードや確認コードが URL に入っていないかを確かめる）。
 *
 * @param page 画面
 * @returns 記録した URL の一覧（テストの間に増えていく）
 */
function recordUrls(page: Page): string[] {
  const urls: string[] = [];
  page.on("request", (r: Request) => urls.push(r.url()));
  return urls;
}

/**
 * エラーの枠（role="alert"）。Next.js が画面の移動を読み上げるための枠（#__next-route-announcer__）も role="alert" なので、それを除く。
 *
 * @param page 画面
 */
function errorBox(page: Page) {
  return page.locator('[role="alert"]:not(#__next-route-announcer__)');
}

test("ゲストには、ログインの案内が出る", async ({ page }) => {
  await page.goto("/mypage/account");
  const notice = page.getByTestId("account-login");
  await expect(notice).toBeVisible();
  await expect(notice.getByRole("link", { name: "ログイン" })).toHaveAttribute("href", "/login?next=%2Fmypage%2Faccount");
  // 検索に出さない
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test.describe("ログインした利用者", () => {
  test.skip(!outputs, "apps/portal/amplify_outputs.json（sandbox）がないので飛ばします");

  let user: TestUser;
  test.beforeAll(async () => {
    user = await ensureTestUser("portal-password");
  });

  /**
   * ログインして、アカウントの設定の画面に移るまで待つ。
   *
   * @param page 画面
   * @param password 使うパスワード
   */
  async function login(page: Page, password: string) {
    await page.goto("/login?next=%2Fmypage%2Faccount");
    await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(user.email);
    await page.getByLabel("パスワード", { exact: true }).fill(password);
    await page.getByRole("button", { name: "サインイン" }).first().click();
    await expect(page).toHaveURL(/\/mypage\/account$/);
    await expect(page.getByTestId("current-email")).toHaveText(user.email);
  }

  /**
   * パスワードの欄を埋めて「パスワードを変える」を押す。
   *
   * @param page 画面
   * @param current 今のパスワード
   * @param next 新しいパスワード
   * @param again 確認のための2回目（省略すると next と同じ）
   */
  async function changePassword(page: Page, current: string, next: string, again = next) {
    const form = page.getByTestId("password-form");
    await form.getByLabel("今のパスワード").fill(current);
    await form.getByLabel("新しいパスワード", { exact: true }).fill(next);
    await form.getByLabel("新しいパスワード（確認のため、もう一度）").fill(again);
    await form.getByRole("button", { name: "パスワードを変える" }).click();
  }

  test("マイページから設定へ移れて、パスワードを変えられる（変えたあと元に戻す）", async ({ page }) => {
    const urls = recordUrls(page);
    const original = user.password;
    const changed = `Bb2#${Date.now()}`;

    await login(page, original);
    // 入口のマイページからのリンク
    await page.goto("/mypage");
    await page.getByRole("link", { name: "アカウントの設定へ" }).click();
    await expect(page).toHaveURL(/\/mypage\/account$/);
    await expect(page.getByText("8文字以上で、英語の大文字")).toBeVisible();

    // 入力欄の autocomplete
    const form = page.getByTestId("password-form");
    await expect(form.getByLabel("今のパスワード")).toHaveAttribute("autocomplete", "current-password");
    await expect(form.getByLabel("新しいパスワード", { exact: true })).toHaveAttribute("autocomplete", "new-password");

    // 送る前に分かるまちがい
    await changePassword(page, original, "short");
    await expect(errorBox(page)).toContainText("新しいパスワードに、次のものが足りません：8文字以上");
    await changePassword(page, original, changed, `${changed}x`);
    await expect(errorBox(page)).toContainText("2回目の入力と一致しません");
    /*
      Cognito が断るとき（今のパスワードが違う・回数の制限）の文。
      本物の Cognito にまちがったパスワードを送ると、テストを何回か動かすうちに回数の制限にかかり、
      本当の変更まで断られるようになるので、ChangePassword の答えを差しかえて確かめます（Cognito には届かない）。
    */
    const cognitoUrl = `https://cognito-idp.${outputs!.auth.aws_region}.amazonaws.com/`;
    for (const [type, text] of [
      ["NotAuthorizedException", "今のパスワードが違うようです"],
      ["LimitExceededException", "しばらく時間をおいてから"],
    ] as const) {
      await page.route(cognitoUrl, (route) =>
        route.request().headers()["x-amz-target"]?.endsWith(".ChangePassword")
          ? route.fulfill({
              status: 400,
              contentType: "application/x-amz-json-1.1",
              body: JSON.stringify({ __type: type, message: "faked" }),
            })
          : route.continue(),
      );
      await changePassword(page, `${original}wrong`, changed);
      await expect(errorBox(page)).toContainText(text);
      await page.unroute(cognitoUrl);
    }

    // 変える
    await changePassword(page, original, changed);
    await expect(page.getByTestId("password-done")).toBeVisible();
    await expect(form.getByLabel("今のパスワード")).toHaveValue(""); // 変えたら入力欄を空に戻す

    // 新しいパスワードでログインし直せる
    await page.getByRole("button", { name: "ログアウト" }).click();
    await expect(page.locator("header").getByRole("link", { name: "ログイン", exact: true })).toBeVisible();
    await login(page, changed);

    // 元に戻す（ほかのテストが同じ利用者を使っても困らないように）
    await changePassword(page, changed, original);
    await expect(page.getByTestId("password-done")).toBeVisible();

    // パスワードが URL に出ていない
    for (const u of urls) {
      expect(u).not.toContain(encodeURIComponent(original));
      expect(u).not.toContain(encodeURIComponent(changed));
    }
  });

  test("メールアドレスの変更の流れ（Cognito への通信は差しかえる。テスト用の利用者のアドレスは変わらない）", async ({ page }) => {
    const urls = recordUrls(page);
    const newEmail = "kamokub-test-portal-password-new@example.com";
    const cognitoUrl = `https://cognito-idp.${outputs!.auth.aws_region}.amazonaws.com/`;
    /** 横取りした操作の名前（本当に Cognito へ送っていないかを、あとで確かめる） */
    const faked: string[] = [];
    let verified = false;

    await login(page, user.password);

    /*
      Cognito の API は、1つの URL に POST し、ヘッダー X-Amz-Target で操作を分けるしくみです。
      変更に関わる3つの操作だけを横取りし、ほか（ログインの更新など）は本物の Cognito に送ります。
    */
    await page.route(cognitoUrl, async (route) => {
      const target = route.request().headers()["x-amz-target"] ?? "";
      const op = target.split(".").pop() ?? "";
      const json = (status: number, body: unknown) =>
        route.fulfill({ status, contentType: "application/x-amz-json-1.1", body: JSON.stringify(body) });
      if (op === "UpdateUserAttributes") {
        faked.push(op);
        return json(200, {
          CodeDeliveryDetailsList: [{ AttributeName: "email", DeliveryMedium: "EMAIL", Destination: "k***@e***" }],
        });
      }
      if (op === "VerifyUserAttribute") {
        faked.push(op);
        const code = JSON.parse(route.request().postData() ?? "{}").Code;
        if (code !== "123456") return json(400, { __type: "CodeMismatchException", message: "Invalid verification code provided" });
        verified = true;
        return json(200, {});
      }
      if (op === "GetUser" && verified) {
        // 変えたあとに今のアドレスを読み直すところ。新しいアドレスを返す
        return json(200, {
          Username: user.sub,
          UserAttributes: [
            { Name: "sub", Value: user.sub },
            { Name: "email", Value: newEmail },
            { Name: "email_verified", Value: "true" },
          ],
        });
      }
      return route.continue();
    });

    const form = page.getByTestId("email-form");
    await expect(form.getByLabel("新しいメールアドレス")).toHaveAttribute("autocomplete", "email");
    // 今と同じアドレス・形の正しくないアドレスは、送る前に断る
    await form.getByLabel("新しいメールアドレス").fill(user.email.toUpperCase());
    await form.getByRole("button", { name: "確認コードを送る" }).click();
    await expect(errorBox(page)).toContainText("今のメールアドレスと同じです");
    await form.getByLabel("新しいメールアドレス").fill("not-an-email");
    await form.getByRole("button", { name: "確認コードを送る" }).click();
    await expect(errorBox(page)).toContainText("形が正しくない");
    expect(faked).toEqual([]);

    // 確認コードを送る → コードの入力欄が出る
    await form.getByLabel("新しいメールアドレス").fill(newEmail);
    await form.getByRole("button", { name: "確認コードを送る" }).click();
    await expect(page.getByTestId("email-code-sent")).toContainText("k***@e***");
    const codeInput = page.getByTestId("email-code-form").getByLabel("確認コード");
    await expect(codeInput).toHaveAttribute("autocomplete", "one-time-code");
    // まだ今のアドレスのまま
    await expect(page.getByTestId("current-email")).toHaveText(user.email);

    // まちがったコード
    await codeInput.fill("000000");
    await page.getByRole("button", { name: "メールアドレスを変える" }).click();
    await expect(errorBox(page)).toContainText("確認コードが違うようです");

    // 正しいコード（全角で入れても受け付ける）
    await codeInput.fill("１２３４５６");
    await page.getByRole("button", { name: "メールアドレスを変える" }).click();
    await expect(page.getByTestId("email-done")).toBeVisible();
    await expect(page.getByTestId("current-email")).toHaveText(newEmail);
    expect(faked).toEqual(["UpdateUserAttributes", "VerifyUserAttribute", "VerifyUserAttribute"]);

    // 確認コードが URL に出ていない
    for (const u of urls) {
      expect(u).not.toContain("123456");
      expect(u).not.toContain("000000");
    }
  });
});
