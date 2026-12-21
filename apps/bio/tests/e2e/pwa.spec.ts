/*
  PWA（ホーム画面に追加して、アプリのように使える Web サイト）の通し確認。apps/aif の pwa.spec.ts と同じ形。
  1. /manifest.webmanifest が 200 で、名前・起動のしかた・アイコンが正しい。アイコンの画像も 200 で取れる
  2. ページの <head> に manifest へのリンク・theme-color・iPhone 用の設定がある
  3. オフラインの案内のページ（/offline）の中身が出て、検索に出さない指定（noindex）がある
  Service Worker の登録は本番のビルドのときだけなので、ここ（開発サーバー）では確かめない（apps/aif の pwa.spec.ts を参照）。
*/
import { expect, test } from "@playwright/test";

test("manifest：200 で、名前・起動のしかた・アイコンが正しい", async ({ request }) => {
  const res = await request.get("/bio/manifest.webmanifest");
  expect(res.status()).toBe(200);
  const m = await res.json();
  expect(m.short_name).toBe("高校生物 演習");
  expect(m.start_url).toBe("/bio/"); // 住所の頭の下（2026-12-21。packages/ui/src/pwa.ts が頭を付ける）
  expect(m.display).toBe("standalone");
  for (const icon of m.icons as { src: string }[]) {
    const img = await request.get(icon.src);
    expect(img.status(), icon.src).toBe(200);
  }
});

test("ページの <head> に manifest・theme-color・iPhone 用の設定がある", async ({ page }) => {
  await page.goto("/bio");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/bio/manifest.webmanifest");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#1f3a68");
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute("content", "高校生物 演習");
});

test("/offline：オフラインの案内が出て、検索に出さない（noindex）", async ({ page }) => {
  const res = await page.goto("/bio/offline");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "インターネットにつながっていません" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
