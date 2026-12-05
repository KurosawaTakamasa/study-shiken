/*
  ================================================================
  トップの「あなたの欄」（2026-12-06 開発者の依頼「ホームがホームっぽくないので、ログインしていれば いま取り組んでいる試験、
  ログアウトであればログインや登録を促す」。src/components/home/PortalHomePanel.tsx）
  ================================================================
    1. ログインしていないとき：ヒーローの下に、登録とログインをすすめる欄が出る。
       「無料で登録」は新規登録のタブで開き、「登録せずに解く」は試験を選ぶ場所（#home-goal）へ移る
    2. ログインしているとき：「おかえりなさい」と連続学習日数、いま取り組んでいる試験のカード（最近解いた順）が出る。
       getPortalOverview の結果を、サンプルのデータに差しかえて確かめる（user.spec.ts と同じやり方）
    3. どの試験も解いていなければ、「まずは試験を選ぶ」の案内が出る

  使うもの：手元の API（playwright.config.ts が動かす）と、テスト用の利用者「portal-e2e」（./local-user.ts）。
*/
// test・expect は、テストごとに別の送り元の IP を名乗る準備をしたもの（./fixtures.ts。手元の API の回数の制限のため）
import { expect, test, type Page } from "./fixtures";

import type { PortalOverview } from "../../../fe/shared/portal-overview";

import { RATE_LIMIT_WAIT_MS, ensureLocalUser, type LocalTestUser } from "./local-user";

/** 2つの試験を勉強している人のサンプル（AWS AI のほうが最近解いている） */
const SAMPLE: PortalOverview = {
  streak: { current: 4, longest: 9, studiedToday: false },
  exams: [
    {
      exam: "fe",
      answeredCount: 85,
      attemptCount: 6,
      lastStudiedAt: "2026-11-28T12:00:00.000Z",
      recentRate: 58,
      pass: { unit: "点", value: 550, target: 600 },
      weak: null,
      next: [{ label: "模擬試験 第3回を解く", href: "https://fe.study-shiken.com/mock/3" }],
    },
    {
      exam: "aif",
      answeredCount: 140,
      attemptCount: 3,
      lastStudiedAt: "2026-11-29T01:00:00.000Z",
      recentRate: 74,
      pass: { unit: "%", value: 75, target: 70 },
      weak: null,
      next: [{ label: "分野3の練習を解く", href: "https://aif.study-shiken.com/sets/aif-p3-01" }],
    },
  ],
};

/**
 * getPortalOverview の結果を、渡したデータに差しかえる（画面が呼ぶ /api/v1/getPortalOverview だけを横取りする）。
 *
 * @param page 画面
 * @param overview 返すデータ
 */
async function fakeOverview(page: Page, overview: PortalOverview) {
  await page.route("**/api/v1/getPortalOverview", (route) => route.fulfill({ json: overview }));
}

test.describe("ログインしていないとき", () => {
  test("登録とログインをすすめる欄が出て、「無料で登録」は新規登録のタブで開く", async ({ page }) => {
    await page.goto("/");
    const guest = page.getByTestId("home-guest");
    await expect(guest).toBeVisible();
    await expect(guest.getByRole("heading", { name: "無料で登録すると、もっと続けやすく" })).toBeVisible();
    await expect(guest.getByTestId("home-guest-login")).toHaveAttribute("href", "/login");
    await expect(guest.getByTestId("home-guest-start")).toHaveAttribute("href", "#home-goal");
    // 骨組みは、状態が分かったら消える
    await expect(page.getByTestId("home-skeleton")).toHaveCount(0);

    await guest.getByTestId("home-guest-register").click();
    await expect(page).toHaveURL(/\/login\?tab=signup$/);
    await expect(page.getByRole("tab", { name: "新規登録" })).toHaveAttribute("aria-selected", "true");
  });

  test("「登録せずに解く」で、試験を選ぶ場所へ移る", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("home-guest-start").click();
    await expect(page).toHaveURL(/#home-goal$/);
    await expect(page.getByRole("heading", { level: 2, name: "目的から選ぶ" })).toBeInViewport();
  });
});

test.describe("ログインしているとき", () => {
  let user: LocalTestUser;
  test.beforeAll(async () => {
    // 回数の制限にかかったときに、待ってやり直す分だけ、時間の上限をのばす（./local-user.ts の説明）
    test.setTimeout(60_000 + RATE_LIMIT_WAIT_MS);
    user = await ensureLocalUser("portal-e2e");
  });

  /** テスト用の利用者でログインして、トップに移るまで待つ */
  async function login(page: Page) {
    await page.goto("/login?next=%2F");
    await page.getByLabel("メールアドレス").fill(user.email);
    await page.getByLabel("パスワード", { exact: true }).fill(user.password);
    await page.getByRole("button", { name: "ログイン", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
  }

  test("「おかえりなさい」と、いま取り組んでいる試験のカードが最近解いた順に出る", async ({ page }) => {
    await fakeOverview(page, SAMPLE);
    await login(page);
    const member = page.getByTestId("home-member");
    await expect(member).toBeVisible();
    // 記録のある人（ログインしている人）には、欄がヒーローより上に出て、ヒーローは題名と短い一文だけになる（packages/ui/src/mobile.css の 7章）
    await expect(page.locator("html")).toHaveClass(/home-member/);
    await expect(page.locator(".hero-panel .hero-member-only")).toBeVisible();
    await expect(page.locator(".hero-panel .hero-guest-only").first()).toBeHidden();
    expect((await member.boundingBox())!.y).toBeLessThan((await page.locator(".hero-panel").boundingBox())!.y);
    await expect(member.getByRole("heading", { name: "おかえりなさい" })).toBeVisible();
    await expect(page.getByTestId("home-streak")).toContainText("連続学習 4日・今日はまだ");
    await expect(page.getByTestId("home-guest")).toHaveCount(0);
    // 最近解いた順：AWS AI（11/29）→ 基本情報（11/28）
    const cards = member.locator("[data-testid^='home-exam-']");
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(0)).toHaveAttribute("data-testid", "home-exam-aif");
    await expect(cards.nth(1)).toHaveAttribute("data-testid", "home-exam-fe");
    const fe = page.getByTestId("home-exam-fe");
    await expect(fe).toContainText("基本情報技術者試験 科目B");
    await expect(fe).toContainText("58%");
    await expect(fe).toContainText("あと50点");
    await expect(page.getByTestId("home-resume-fe")).toHaveAttribute("href", "https://fe.study-shiken.com/mock/3");
  });

  test("どの試験も解いていなければ、「まずは試験を選ぶ」の案内が出る", async ({ page }) => {
    await fakeOverview(page, { streak: null, exams: [] });
    await login(page);
    const empty = page.getByTestId("home-member-empty");
    await expect(empty).toBeVisible();
    await expect(empty.getByRole("link", { name: "まずは試験を選ぶ" })).toHaveAttribute("href", "#home-goal");
  });
});
