/*
  PWA（ホーム画面に追加して、アプリのように使える Web サイト）の通し確認。AWS AI のアプリの同じテストのコピー。

  1. /manifest.webmanifest が 200 で、名前・起動のしかた・アイコンが正しい。アイコンの画像も 200 で取れる
  2. ページの <head> に manifest へのリンク・theme-color・iPhone 用の設定がある
  3. オフラインの案内のページ（/offline）の中身が出て、検索に出さない指定（noindex）がある
  4. （本番の形のときだけ）Service Worker が登録され、オフラインにすると /offline の案内が出る。Chrome がインストールできると判断する

  ふだんの E2E は開発サーバー（npm run dev）で動かします。開発サーバーでは Service Worker を登録しない決まり
  （packages/ui/src/ServiceWorkerRegister.tsx）なので、4 は E2E_BASE_URL を指定したときだけ動かします。
  例：npm run build && npx next start -p 4000 を動かしておいて、E2E_BASE_URL=http://localhost:4000 npx playwright test pwa
*/
import { expect, test } from "@playwright/test";

test("manifest：200 で、名前・起動のしかた・アイコンが正しい", async ({ request }) => {
  const res = await request.get("/joho1/manifest.webmanifest");
  expect(res.status()).toBe(200);
  const m = await res.json();
  expect(m.short_name).toBe("情報Ⅰ模試");
  expect(m.start_url).toBe("/joho1/"); // 住所の頭の下（2026-12-21。packages/ui/src/pwa.ts が頭を付ける）
  expect(m.display).toBe("standalone");
  expect(m.lang).toBe("ja");
  expect(m.theme_color).toBe("#1f3a68");
  // アイコンの画像が本当に取れること（取れないと、ホーム画面に追加できない）
  for (const icon of m.icons as { src: string; sizes: string }[]) {
    const img = await request.get(icon.src);
    expect(img.status(), icon.src).toBe(200);
    expect(img.headers()["content-type"]).toContain("image/png");
  }
});

test("ページの <head> に manifest・theme-color・iPhone 用の設定がある", async ({ page }) => {
  await page.goto("/joho1");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/joho1/manifest.webmanifest");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#1f3a68");
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute("content", "情報Ⅰ模試");
});

test("/offline：オフラインの案内が出て、検索に出さない（noindex）", async ({ page }) => {
  const res = await page.goto("/joho1/offline");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "インターネットにつながっていません" })).toBeVisible();
  await expect(page.getByRole("button", { name: "もう一度読み込む" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("本番の形：Service Worker が登録され、オフラインで /offline の案内が出る", async ({ page, context, browserName }) => {
  test.skip(!process.env.E2E_BASE_URL, "開発サーバーでは Service Worker を登録しないため（ファイル先頭の説明）");

  await page.goto("/joho1");
  // Service Worker が動き始め、このページを受け持つ（controller が入る）まで待つ
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null && navigator.serviceWorker?.controller !== undefined);
  const scriptURL = await page.evaluate(async () => (await navigator.serviceWorker.ready).active?.scriptURL ?? "");
  expect(scriptURL).toMatch(/\/sw\.js$/);

  // Chrome が「インストールできる」と判断するか（できない理由の一覧が空であること）。Chrome の開発者向けの命令（CDP）で聞く
  if (browserName === "chromium") {
    const cdp = await context.newCDPSession(page);
    const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
    expect(installabilityErrors).toEqual([]);
  }

  // オフラインにして、まだ開いていないページを開くと、/offline の案内が出る（URL は開こうとしたページのまま）
  await context.setOffline(true);
  await page.goto("/joho1/mock");
  await expect(page.getByTestId("offline-notice")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "インターネットにつながっていません" })).toBeVisible();
  await context.setOffline(false);
});
