/*
  ================================================================
  トップの「あなたの欄」（2026-12-06 開発者の依頼「ホームがホームっぽくない」。src/components/HomePanel.tsx）
  ================================================================
    1. ログインしていないとき：登録とログインをすすめる欄が出て、3つのボタンがある。
       「無料で登録」を押すと、ログインの画面が、はじめから「新規登録」のタブで開く（?tab=signup）
    2. ログインしているとき：あいさつと連続学習日数の欄が出て、登録の案内は出ない。マイページへのリンクがある
  ログインしている形は、user.spec.ts と同じ、global-setup.ts が用意したログインの印（AUTH_STATE_FILE）を使う。
*/
import { expect, test } from "@playwright/test";

import { AUTH_STATE_FILE } from "./local-user";

test.describe("ログインしていないとき", () => {
  test("登録とログインをすすめる欄が出て、「無料で登録」で新規登録のタブが開く", async ({ page }) => {
    await page.goto("/");
    const panel = page.getByTestId("home-guest");
    await expect(panel).toBeVisible();
    await expect(page.getByTestId("home-member")).toHaveCount(0);
    await expect(panel.getByRole("link", { name: "無料で登録" })).toHaveAttribute("href", "/login?tab=signup");
    await expect(panel.getByRole("link", { name: "ログイン", exact: true })).toHaveAttribute("href", "/login");
    // 「登録せずに解く」は、ログインなしで解ける模擬試験の第1回へ
    await expect(panel.getByTestId("home-guest-start")).toHaveAttribute("href", /^\/sets\//);

    await panel.getByRole("link", { name: "無料で登録" }).click();
    await expect(page).toHaveURL(/\/login\?tab=signup/);
    await expect(page.getByRole("tab", { name: "新規登録" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("パスワード（確認）")).toBeVisible();
  });
});

test.describe("ログインしているとき", () => {
  test.use({ storageState: AUTH_STATE_FILE });

  test("あいさつと連続学習日数の欄が出て、登録の案内は出ない", async ({ page }) => {
    await page.goto("/");
    const panel = page.getByTestId("home-member");
    await expect(panel).toBeVisible();
    // 記録のある人（ログインしている人）には、欄がヒーローより上に出て、ヒーローは題名と短い一文だけになる（packages/ui/src/mobile.css の 7章）
    await expect(page.locator("html")).toHaveClass(/home-member/);
    await expect(page.locator(".hero-panel .hero-member-only")).toBeVisible();
    await expect(page.locator(".hero-panel .hero-guest-only").first()).toBeHidden();
    expect((await panel.boundingBox())!.y).toBeLessThan((await page.locator(".hero-panel").boundingBox())!.y);
    await expect(panel.getByRole("heading", { name: "おかえりなさい" })).toBeVisible();
    await expect(panel.getByTestId("home-streak")).toContainText("連続学習");
    await expect(panel.getByRole("link", { name: "マイページで成績を見る" })).toHaveAttribute("href", "/mypage");
    await expect(page.getByTestId("home-guest")).toHaveCount(0);
  });
});
