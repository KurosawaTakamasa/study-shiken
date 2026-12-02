/*
  ================================================================
  アカウントの設定（/mypage/account）の通し確認（2026-11-29 docs/spec/10-multi-exam.md 9-11。CF-6 から手元の API で）
  ================================================================
    1. ゲストには、ログインの案内が出る
    2. ログインした利用者で、パスワードを変える → 新しいパスワードでログインし直せる → 元のパスワードに戻す
       （決まりを満たさない・2回の入力が違う・今のパスワードが違う・回数の制限、のときの文も確かめる）
       パスワードの変更は、本物の手元の API（Better Auth の /auth/change-password）で確かめます。
    3. メールアドレスの変更の流れ：新しいアドレス → 確認コードの入力欄 → まちがったコードの文 → 正しいコードで「変えました」
       手元の API は確認コードをメールで送らず、ログに出すだけなので、テストからはコードを読めません。
       そこで、このサイトの /api/auth/email-otp/request-email-change・change-email への通信を page.route で横取りして、
       決まった答えを返します（API には届かないので、テスト用の利用者のアドレスは変わらない）。
       変えたあとに今のアドレスを読み直す /api/auth/get-session は、本物の答えのアドレスだけを新しいものに差しかえます。
    どのテストでも、パスワードや確認コードが URL に出ていないことを確かめます。

  使うもの：手元の API（playwright.config.ts が動かす）と、テスト用の利用者「portal-password」
  （./local-user.ts の ensureLocalUser で作る）。パスワードを変えるテストなので、ほかの E2E と同じ利用者だと、
  同時に動いたときにログインできなくなるため、専用の利用者にしています（このファイルの中も1つずつ順に動かす）。
  前の実行が途中で止まって、パスワードが変わったままになっていても、最初に元へ戻します（restorePassword）。
*/
// test・expect は、テストごとに別の送り元の IP を名乗る準備をしたもの（./fixtures.ts。手元の API の回数の制限のため）
import { expect, test, testClientIp, type Page, type Request } from "./fixtures";
import { RATE_LIMIT_WAIT_MS, ensureLocalUser, type LocalTestUser } from "./local-user";

/** 手元の API（cf dev）。最初にパスワードを元へ戻すときだけ、直接呼ぶ */
/*
  ログインのしくみの入口の頭。手元では API（cf dev）を直接呼ぶ。Cloudflare の上の dev に当てるとき（E2E_BASE_URL）は、
  API は外から直接呼べないので、画面の取り次ぎ（<画面の URL>/api/auth/…）を通す
*/
const REMOTE_BASE = process.env.E2E_BASE_URL;
const AUTH_BASE = REMOTE_BASE ? `${REMOTE_BASE}/api/auth` : `${process.env.API_ORIGIN ?? "http://localhost:8787"}/auth`;

/** テストで変える先のパスワード（手元だけのテスト用の値。決まり＝8文字以上・英大文字・英小文字・数字・記号 を満たす） */
const CHANGED_PASSWORD = "Portal-Changed-Passw0rd!";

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

/**
 * 前の実行が途中で止まり、パスワードが CHANGED_PASSWORD のままになっていたら、元のパスワードに戻す。
 * 手元の API に直接ログインして、その cookie で /auth/change-password を呼びます。
 * origin の見出しは、API が受け付ける画面のサイト（TRUSTED_ORIGINS にある http://localhost:3002）にします
 * （Better Auth は、ほかのサイトからの書き込みの要求を断るため）。
 *
 * @param user テスト用の利用者
 */
async function restorePassword(user: LocalTestUser) {
  // cf-connecting-ip ＝ 送り元の IP。回数の制限をほかのテストと分けるため（./fixtures.ts の説明）
  // Cloudflare の上に当てるときは cf-connecting-ip を付けない（付けると断られる。./fixtures.ts の説明）
  const headers: Record<string, string> = REMOTE_BASE
    ? { "content-type": "application/json", origin: REMOTE_BASE }
    : { "content-type": "application/json", origin: "http://localhost:3002", "cf-connecting-ip": testClientIp() };
  const signIn = async (password: string) =>
    fetch(`${AUTH_BASE}/sign-in/email`, { method: "POST", headers, body: JSON.stringify({ email: user.email, password }) });
  if ((await signIn(user.password)).ok) return; // 元のパスワードのまま
  const res = await signIn(CHANGED_PASSWORD);
  if (!res.ok) throw new Error(`テスト用の利用者にログインできません（状態番号 ${res.status}）`);
  // Set-Cookie の「名前=値」の部分だけを集めて、次の要求の cookie にする
  const cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const changed = await fetch(`${AUTH_BASE}/change-password`, {
    method: "POST",
    headers: { ...headers, cookie },
    body: JSON.stringify({ currentPassword: CHANGED_PASSWORD, newPassword: user.password }),
  });
  if (!changed.ok) throw new Error(`テスト用の利用者のパスワードを戻せません（状態番号 ${changed.status}）`);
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
  let user: LocalTestUser;
  test.beforeAll(async () => {
    // 回数の制限にかかったときに、待ってやり直す分だけ、時間の上限をのばす（./local-user.ts の説明）
    test.setTimeout(60_000 + RATE_LIMIT_WAIT_MS);
    user = await ensureLocalUser("portal-password");
    await restorePassword(user);
  });

  /**
   * ログインして、アカウントの設定の画面に移るまで待つ。
   *
   * @param page 画面
   * @param password 使うパスワード
   */
  async function login(page: Page, password: string) {
    await page.goto("/login?next=%2Fmypage%2Faccount");
    await page.getByLabel("メールアドレス").fill(user.email);
    await page.getByLabel("パスワード", { exact: true }).fill(password);
    // 「ログイン」はタブとボタンの両方にあるので、ボタン（role="button"）を押す
    await page.getByRole("button", { name: "ログイン", exact: true }).click();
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
    const changed = CHANGED_PASSWORD;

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

    // 今のパスワードが違う（本物の手元の API が INVALID_PASSWORD で断る）
    await changePassword(page, `${original}wrong`, changed);
    await expect(errorBox(page)).toContainText("今のパスワードが違うようです");

    /*
      回数の制限（429）の文。本物の API で回数の制限にかけると、しばらくほかのテストも動かなくなるので、
      このサイトの /api/auth/change-password の答えだけを差しかえて確かめます（API には届かない）。
    */
    await page.route("**/api/auth/change-password", (route) =>
      route.fulfill({ status: 429, json: { message: "Too many requests. Please try again later." } }),
    );
    await changePassword(page, original, changed);
    await expect(errorBox(page)).toContainText("しばらく時間をおいてから");
    await page.unroute("**/api/auth/change-password");

    // 変える
    await changePassword(page, original, changed);
    await expect(page.getByTestId("password-done")).toBeVisible();
    await expect(form.getByLabel("今のパスワード")).toHaveValue(""); // 変えたら入力欄を空に戻す

    // 新しいパスワードでログインし直せる
    await page.getByRole("button", { name: "ログアウト" }).click();
    await expect(page.locator("header").getByRole("link", { name: "ログイン", exact: true })).toBeVisible();
    await login(page, changed);

    // 元に戻す（次に動かしたときも、同じパスワードでログインできるように）
    await changePassword(page, changed, original);
    await expect(page.getByTestId("password-done")).toBeVisible();

    // パスワードが URL に出ていない
    for (const u of urls) {
      expect(u).not.toContain(encodeURIComponent(original));
      expect(u).not.toContain(encodeURIComponent(changed));
      expect(u).not.toContain(original);
      expect(u).not.toContain(changed);
    }
  });

  test("メールアドレスの変更の流れ（API への通信は差しかえる。テスト用の利用者のアドレスは変わらない）", async ({ page }) => {
    const urls = recordUrls(page);
    const newEmail = "portal-password-new@e2e.example.com";
    /** 横取りした入口の名前（本当に API へ送っていないかを、あとで確かめる） */
    const faked: string[] = [];
    /** 横取りした要求の本文（新しいアドレス・確認コードが本文で送られていることを確かめる） */
    const bodies: Record<string, unknown>[] = [];
    let verified = false;

    await login(page, user.password);

    /*
      変更に関わる2つの入口だけを横取りし、ほか（ログイン状態の確認など）は本物の手元の API に送ります。
      get-session は、変えたあと（verified）だけ、本物の答えのアドレスを新しいものに差しかえます。
    */
    await page.route("**/api/auth/email-otp/request-email-change", async (route) => {
      faked.push("request-email-change");
      bodies.push(route.request().postDataJSON());
      await route.fulfill({ json: { success: true } });
    });
    await page.route("**/api/auth/email-otp/change-email", async (route) => {
      faked.push("change-email");
      const body = route.request().postDataJSON() as { newEmail: string; otp: string };
      bodies.push(body);
      if (body.otp !== "123456") return route.fulfill({ status: 400, json: { code: "INVALID_OTP", message: "Invalid OTP" } });
      verified = true;
      await route.fulfill({ json: { success: true } });
    });
    await page.route("**/api/auth/get-session", async (route) => {
      const res = await route.fetch();
      const json = await res.json();
      if (verified && json?.user) json.user.email = newEmail;
      await route.fulfill({ response: res, json });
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
    await expect(page.getByTestId("email-code-sent")).toContainText(newEmail);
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
    expect(faked).toEqual(["request-email-change", "change-email", "change-email"]);
    expect(bodies).toEqual([{ newEmail }, { newEmail, otp: "000000" }, { newEmail, otp: "123456" }]);

    // 確認コードが URL に出ていない
    for (const u of urls) {
      expect(u).not.toContain("123456");
      expect(u).not.toContain("000000");
    }
  });
});
