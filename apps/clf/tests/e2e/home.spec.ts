/*
  ================================================================
  トップの「あなたの欄」（2026-12-06 開発者の依頼「ホームをホームらしく」。packages/cert-ui/src/components/HomeWelcome.tsx）
  ================================================================
    1. ログインしていないと、登録をすすめる欄が出る（「無料で登録」は新規登録のタブ、「ログイン」、「先に…を解いてみる」は第1回）
    2. ログインしていると、「おかえりなさい」の欄が、ヒーローより上（ヘッダーのすぐ下）に出て、ヒーローは小さくなる。
       連続学習の行とマイページへのリンクがある
       （テスト用の利用者は global-setup.ts が用意する。user.spec.ts と同じしくみ）
    3. トップのヒーローとサムネイルに、絵柄（aria-hidden の SVG）が入っている
    4. 解いている途中の回（API の listCertInProgress。2026-12-06）が、ホームの「続きから」（1つめは大きく、2つめから3つは小さな行）と、
       マイページの「解いている途中」（全部）に出る。一覧の中身は page.route で決めた値に差しかえる
       （本人の分だけ・数だけを返すことは、API の単体テスト apps/api/tests/in-progress.test.ts で確かめている）
  CLF・SAA・AIB・SC で同じ部品なので、代表としてこのサイトで確かめる。
*/
import { expect, test } from "@playwright/test";

import { EXAM } from "./exam";
import { AUTH_STATE_FILE } from "./local-user";

/** 解いている途中の回のサンプル（最後に触った順。API が返す形と同じで、答えた数と全部の数だけ） */
const IN_PROGRESS = [
  { no: "mock-02", title: "模擬試験 第2回", mode: "mock", answered: 12, total: 65, at: "2026-12-05T10:00:00.000Z" },
  { no: "p1-01", title: "分野1の練習 第1回", mode: "practice", answered: 3, total: 10, at: "2026-12-04T10:00:00.000Z" },
  { no: "p2-01", title: "分野2の練習 第1回", mode: "practice", answered: 1, total: 10, at: "2026-12-03T10:00:00.000Z" },
  { no: "p3-01", title: "分野3の練習 第1回", mode: "practice", answered: 7, total: 10, at: "2026-12-02T10:00:00.000Z" },
].map((x, i) => ({
  exam: EXAM,
  sessionId: `e2e-session-${i}`,
  setId: `${EXAM}-${x.no}`,
  title: x.title,
  mode: x.mode,
  answered: x.answered,
  total: x.total,
  lastTouchedAt: x.at,
  deadline: null,
  href: `/sets/${EXAM}-${x.no}`,
}));

test.describe("ログインしていないとき", () => {
  test("登録をすすめる欄が出て、3つのボタンがそれぞれの画面へつながる", async ({ page }) => {
    await page.goto("/clf");
    const panel = page.getByTestId("home-guest");
    await expect(panel).toBeVisible();
    await expect(page.getByTestId("home-member")).toHaveCount(0);
    // ログインしていない人には、今までどおりヒーローが上で、札などもそのまま出る（欄はヒーローの下）
    await expect(page.locator("html")).not.toHaveClass(/home-member/);
    await expect(page.getByTestId("home-highlights")).toBeVisible();
    expect((await panel.boundingBox())!.y).toBeGreaterThan((await page.locator(".hero-panel").boundingBox())!.y);
    await expect(panel.getByRole("heading", { level: 2 })).toHaveText("無料で登録すると、もっと続けやすく");
    await expect(panel.getByTestId("home-guest-login")).toHaveAttribute("href", "/clf/login");
    await expect(panel.getByTestId("home-guest-start")).toHaveAttribute("href", `/sets/${EXAM}-mock-01`);

    // 「無料で登録」は、はじめから新規登録のタブが開いた画面へ
    await panel.getByTestId("home-guest-register").click();
    await expect(page).toHaveURL(/\/login\?tab=signup$/);
    await expect(page.getByRole("tab", { name: "新規登録" })).toHaveAttribute("aria-selected", "true");
  });

  test("ヒーローとサムネイルの絵柄は、読み上げない飾りとして入っている", async ({ page }) => {
    await page.goto("/clf");
    const heroArt = page.locator(".hero-panel .hero-art");
    await expect(heroArt).toHaveAttribute("aria-hidden", "true");
    await expect(heroArt.locator("svg")).toHaveCount(2);
  });
});

test.describe("ログインしているとき", () => {
  test.use({ storageState: AUTH_STATE_FILE });

  test("「おかえりなさい」の欄に、連続学習の行とマイページへのリンクが出る", async ({ page }) => {
    await page.goto("/clf");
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
    await expect(panel.getByRole("link", { name: "マイページで記録を見る" })).toHaveAttribute("href", "/clf/mypage");
  });

  test("解いている途中の回が、ホームでは1つめを大きく・2つめから3つを小さな行で、マイページでは全部出る（2026-12-06）", async ({ page }) => {
    // 画面は、この試験の ID を付けて一覧を聞く（ほかの試験の回は API が返さない）
    await page.route("**/api/v1/listCertInProgress", async (route) => {
      expect(route.request().postDataJSON()).toEqual({ exam: EXAM });
      await route.fulfill({ json: IN_PROGRESS });
    });
    await page.goto("/clf");
    const resume = page.getByTestId("home-resume");
    await expect(resume).toContainText("模擬試験 第2回");
    await expect(resume).toContainText("12 / 65 問 解答済み");
    await expect(resume.getByRole("link", { name: "続きから解く" })).toHaveAttribute("href", `/sets/${EXAM}-mock-02`);
    // 2つめからは小さな行で、3つまで（4つめはマイページで見る）
    const rows = page.getByTestId("home-resume-row");
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toContainText("分野1の練習 第1回");
    await expect(rows.nth(0)).toHaveAttribute("href", `/sets/${EXAM}-p1-01`);

    await page.goto("/clf/mypage");
    const list = page.getByTestId("mypage-in-progress");
    await expect(list).toBeVisible();
    await expect(list.getByTestId("mypage-in-progress-row")).toHaveCount(4);
    await expect(list.getByTestId("mypage-in-progress-row").nth(3)).toContainText("7 / 10 問 解答済み");
  });

  test("解いている途中の回がなければ、「続きから」は出ない", async ({ page }) => {
    await page.route("**/api/v1/listCertInProgress", (route) => route.fulfill({ json: [] }));
    await page.goto("/clf");
    await expect(page.getByTestId("home-member")).toBeVisible();
    await expect(page.getByTestId("home-resume")).toHaveCount(0);
  });
});
