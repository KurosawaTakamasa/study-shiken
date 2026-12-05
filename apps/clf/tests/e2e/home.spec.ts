/*
  ================================================================
  トップの「あなたの欄」（2026-12-06 開発者の依頼「ホームをホームらしく」。packages/cert-ui/src/components/HomeWelcome.tsx）
  ================================================================
    1. ログインしていないと、登録をすすめる欄が出る（「無料で登録」は新規登録のタブ、「ログイン」、「登録せずに解く」は第1回）
    2. ログインしていると、「おかえりなさい」の欄が、ヒーローより上（ヘッダーのすぐ下）に出て、ヒーローは小さくなる。
       連続学習の行とマイページへのリンクがある
       （テスト用の利用者は global-setup.ts が用意する。user.spec.ts と同じしくみ）
    3. トップのヒーローとサムネイルに、絵柄（aria-hidden の SVG）が入っている
  CLF・SAA・AIB・SC で同じ部品なので、代表としてこのサイトで確かめる。
*/
import { expect, test } from "@playwright/test";

import { EXAM } from "./exam";
import { AUTH_STATE_FILE } from "./local-user";

test.describe("ログインしていないとき", () => {
  test("登録をすすめる欄が出て、3つのボタンがそれぞれの画面へつながる", async ({ page }) => {
    await page.goto("/");
    const panel = page.getByTestId("home-guest");
    await expect(panel).toBeVisible();
    await expect(page.getByTestId("home-member")).toHaveCount(0);
    // ログインしていない人には、今までどおりヒーローが上で、札などもそのまま出る（欄はヒーローの下）
    await expect(page.locator("html")).not.toHaveClass(/home-member/);
    await expect(page.getByTestId("home-highlights")).toBeVisible();
    expect((await panel.boundingBox())!.y).toBeGreaterThan((await page.locator(".hero-panel").boundingBox())!.y);
    await expect(panel.getByRole("heading", { level: 2 })).toHaveText("無料で登録すると、もっと続けやすく");
    await expect(panel.getByTestId("home-guest-login")).toHaveAttribute("href", "/login");
    await expect(panel.getByTestId("home-guest-start")).toHaveAttribute("href", `/sets/${EXAM}-mock-01`);

    // 「無料で登録」は、はじめから新規登録のタブが開いた画面へ
    await panel.getByTestId("home-guest-register").click();
    await expect(page).toHaveURL(/\/login\?tab=signup$/);
    await expect(page.getByRole("tab", { name: "新規登録" })).toHaveAttribute("aria-selected", "true");
  });

  test("ヒーローとサムネイルの絵柄は、読み上げない飾りとして入っている", async ({ page }) => {
    await page.goto("/");
    const heroArt = page.locator(".hero-panel .hero-art");
    await expect(heroArt).toHaveAttribute("aria-hidden", "true");
    await expect(heroArt.locator("svg")).toHaveCount(2);
  });
});

test.describe("ログインしているとき", () => {
  test.use({ storageState: AUTH_STATE_FILE });

  test("「おかえりなさい」の欄に、連続学習の行とマイページへのリンクが出る", async ({ page }) => {
    await page.goto("/");
    const panel = page.getByTestId("home-member");
    await expect(panel).toBeVisible();
    // 記録のある人（ログインしている人）には、欄がヒーローより上に出て、ヒーローは題名と短い一文だけになる（packages/ui/src/mobile.css の 7章）
    await expect(page.locator("html")).toHaveClass(/home-member/);
    await expect(page.locator(".hero-panel .hero-member-only")).toBeVisible();
    await expect(page.locator(".hero-panel .hero-guest-only").first()).toBeHidden();
    expect((await panel.boundingBox())!.y).toBeLessThan((await page.locator(".hero-panel").boundingBox())!.y);
    await expect(page.getByTestId("home-guest")).toHaveCount(0);
    await expect(panel.getByRole("heading", { level: 2 })).toHaveText("おかえりなさい");
    await expect(panel.getByTestId("home-streak")).toContainText("連続学習");
    await expect(panel.getByRole("link", { name: "マイページで記録を見る" })).toHaveAttribute("href", "/mypage");
  });
});
