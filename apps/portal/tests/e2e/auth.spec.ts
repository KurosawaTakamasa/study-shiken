/*
  入口のサイトの、ゲスト（ログインしていない人）から見たログインまわりの通し確認（2026-11-29 docs/spec/10-multi-exam.md 9-11）。
    1. トップのヘッダーに「ログイン」が出て、押すと /login が開く
    2. /login にログインの画面（共通の AuthScreen。CF-6 から）が出て、新規登録のタブに規約への同意のチェックボックスがある
       （チェックを入れるまで「アカウントを作る」を押せない）
    3. /mypage は、ゲストにはログインの案内が出る
    4. /login・/mypage は検索に出さない（noindex）で、sitemap.xml にも載っていない
  ゲストのテストですが、ログイン状態の確認（/api/auth/get-session）で手元の API を呼びます（playwright.config.ts が動かす）。
*/
// test・expect は、テストごとに別の送り元の IP を名乗る準備をしたもの（./fixtures.ts。手元の API の回数の制限のため）
import { expect, test } from "./fixtures";

test("トップ：ヘッダーに「ログイン」が出て、押すとログインの画面が開く", async ({ page }) => {
  await page.goto("/");
  const login = page.locator("header").getByRole("link", { name: "ログイン", exact: true });
  await expect(login).toBeVisible();
  await login.click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { level: 1, name: "ログイン・新規登録" })).toBeVisible();
  // ログインの入力欄（「ログイン」はタブとボタンの両方にあるので、役割〈role〉で分ける）
  await expect(page.getByLabel("パスワード", { exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "ログイン" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "ログイン", exact: true })).toBeVisible();

  // 新規登録のタブには、規約とポリシーへの同意のチェックボックスがあり、リンクは入口の規約のページを新しいタブで開く
  await page.getByRole("tab", { name: "新規登録" }).click();
  const consent = page.getByTestId("signup-consent");
  await expect(consent).toBeVisible();
  await expect(consent.getByRole("link", { name: "利用規約" })).toHaveAttribute("href", "/legal/terms");
  await expect(consent.getByRole("link", { name: "プライバシーポリシー" })).toHaveAttribute("href", "/legal/privacy");
  await expect(consent.getByRole("link", { name: "プライバシーポリシー" })).toHaveAttribute("target", "_blank");
  // チェックを入れるまで「アカウントを作る」は押せない
  const create = page.getByRole("button", { name: "アカウントを作る" });
  await expect(create).toBeDisabled();
  await consent.getByRole("checkbox").check();
  await expect(create).toBeEnabled();
});

test("/mypage：ゲストにはログインの案内が出る", async ({ page }) => {
  await page.goto("/mypage");
  await expect(page.getByRole("heading", { level: 1, name: "マイページ" })).toBeVisible();
  const notice = page.getByTestId("mypage-login");
  await expect(notice).toBeVisible();
  await expect(notice.getByRole("link", { name: "ログイン・新規登録" })).toHaveAttribute("href", "/login?next=%2Fmypage");
});

test("/login・/mypage は noindex で、sitemap.xml に載っていない", async ({ page, request }) => {
  for (const path of ["/login", "/mypage"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).not.toContain("/login");
  expect(sitemap).not.toContain("/mypage");
});

test("スマホ幅（375px）：ヘッダーとマイページの案内が、横にはみ出さない", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const path of ["/", "/mypage", "/login"]) {
    await page.goto(path);
    // 2026-11-29 から、スマホではヘッダーのリンクを「メニュー」の中に入れた（MobileMenu.tsx）ので、メニューを開いて確かめる
    await page.getByRole("button", { name: "メニュー" }).click();
    await expect(page.getByTestId("mobile-menu").getByRole("link", { name: "ログイン", exact: true })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
