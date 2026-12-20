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
    await page.goto(("/aif"));
    const panel = page.getByTestId("home-guest");
    await expect(panel).toBeVisible();
    await expect(page.getByTestId("home-member")).toHaveCount(0);
    await expect(panel.getByRole("link", { name: "無料で登録" })).toHaveAttribute("href", "/aif/login?tab=signup");
    await expect(panel.getByRole("link", { name: "ログイン", exact: true })).toHaveAttribute("href", "/aif/login");
    // 「先に…を解いてみる」は、ログインなしで解ける模擬試験の第1回へ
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
    await page.goto(("/aif"));
    const panel = page.getByTestId("home-member");
    await expect(panel).toBeVisible();
    // 記録のある人（ログインしている人）には、欄がヒーローより上に出て、ヒーローは題名と短い一文だけになる（packages/ui/src/mobile.css の 7章）
    await expect(page.locator("html")).toHaveClass(/home-member/);
    await expect(page.locator(".hero-panel .hero-member-only")).toBeVisible();
    await expect(page.locator(".hero-panel .hero-guest-only").first()).toBeHidden();
    expect((await panel.boundingBox())!.y).toBeLessThan((await page.locator(".hero-panel").boundingBox())!.y);
    await expect(panel.getByRole("heading", { name: "おかえりなさい" })).toBeVisible();
    await expect(panel.getByTestId("home-streak")).toContainText("連続学習");
    await expect(panel.getByRole("link", { name: "マイページで成績を見る" })).toHaveAttribute("href", "/aif/mypage");
    await expect(page.getByTestId("home-guest")).toHaveCount(0);
  });

  test("解いている途中の回（listAifInProgress）が、ホームの「続きから」とマイページに出る（2026-12-06）", async ({ page }) => {
    // 一覧の中身は差しかえる（本人の分だけ・数だけを返すことは、API の単体テスト apps/api/tests/in-progress.test.ts で確かめている）
    const item = (setId: string, title: string, answered: number, total: number, at: string, i: number) => ({
      exam: "aif",
      sessionId: `e2e-aif-${i}`,
      setId,
      title,
      mode: setId.includes("mock") ? "mock" : "practice",
      answered,
      total,
      lastTouchedAt: at,
      deadline: null,
      href: `/sets/${setId}`,
    });
    await page.route("**/api/v1/listAifInProgress", (route) =>
      route.fulfill({
        json: [
          item("aif-p2-01", "分野2の練習 第1回", 4, 10, "2026-12-05T10:00:00.000Z", 0),
          item("aif-mock-03", "模擬試験 第3回", 20, 65, "2026-12-04T10:00:00.000Z", 1),
        ],
      }),
    );
    await page.goto(("/aif"));
    const resume = page.getByTestId("home-resume");
    await expect(resume).toContainText("分野2の練習 第1回");
    await expect(resume).toContainText("4 / 10 問 解答済み");
    await expect(resume.getByRole("link", { name: "続きから解く" })).toHaveAttribute("href", "/aif/sets/aif-p2-01");
    await expect(page.getByTestId("home-resume-row")).toHaveCount(1);
    await expect(page.getByTestId("home-resume-row")).toHaveAttribute("href", "/aif/sets/aif-mock-03");

    await page.goto("/aif/mypage");
    await expect(page.getByTestId("mypage-in-progress-row")).toHaveCount(2);
  });
});
