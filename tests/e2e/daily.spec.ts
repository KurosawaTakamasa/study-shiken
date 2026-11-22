/*
  今日のおすすめ問題（M11）の通し確認。
    1. ゲスト：トップのカードから /daily へ。範囲の今日の問題を解くと、正誤・解説・ログインの案内が出る
    2. ゲスト・スマホ幅（375px）：解いたあとも横にはみ出さない
    3. ログインした人（記録なし）：日替わりの案内が出る。解くと、開き直したときとトップのカードに「今日は解きました」

  ログインを使うテストは sandbox の Cognito に利用者を作るので、公開された画面（E2E_BASE_URL）には当てません。
  （1・2 はゲストだけなので、公開された画面にも当てられます）
*/
import fs from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { dailyPool, dailyPoolSetIds, pickPoolQuestion } from "../../shared/daily-question";
import { jstDate } from "../../shared/date";
import { clearAnswerHistory, ensureTestUser, type TestUser } from "../integration/test-users";

/** 範囲（模擬試験 第1〜3回）の今日の問題（サーバーと同じ関数で求める） */
function todaysPoolQuestion(): string {
  const sets: { id: string; questionIds: string[] }[] = JSON.parse(
    fs.readFileSync(path.join("content", "sets", "sets.json"), "utf8"),
  ).sets;
  const pool = dailyPool(dailyPoolSetIds().map((id) => sets.find((s) => s.id === id)!));
  return pickPoolQuestion(pool, jstDate(new Date()))!;
}

/** 答えを1つ選んで「解答する」を押し、正誤が出るまで待つ */
async function answerWithA(page: Page) {
  await page.getByRole("button", { name: "ア", exact: true }).click();
  await page.getByRole("button", { name: "解答する" }).click();
  await expect(page.getByTestId("single-verdict")).toBeVisible();
}

test("ゲスト：トップのカードから今日のおすすめ問題を解くと、正誤と解説とログインの案内が出る", async ({ page }) => {
  await page.goto("/");
  const card = page.getByTestId("daily-card");
  await expect(card.getByRole("heading", { name: "今日のおすすめ問題" })).toBeVisible();
  await expect(card.getByTestId("daily-card-meta")).toBeVisible();
  await expect(card).toContainText("日替わりで選びました");
  await card.getByRole("link", { name: "今日の問題を解く" }).click();

  await expect(page).toHaveURL(/\/daily$/);
  await expect(page.getByRole("heading", { level: 1, name: "今日のおすすめ問題" })).toBeVisible();
  await expect(page.locator("article[data-question-id]")).toHaveAttribute("data-question-id", todaysPoolQuestion());
  /*
    解く前のページには、解説の見出し「出題のねらい」がない。
    getByText ではなく見出し（heading）で探すのは、トップページの「このサイトの特長」にも同じ言葉があり、
    Next.js 16 では移る前のページを見えない形で残すので、その文に当たってしまうため（見えない要素は getByRole の対象外）。
  */
  const aimHeading = page.getByRole("heading", { name: "出題のねらい" });
  await expect(aimHeading).toHaveCount(0);

  await answerWithA(page);
  await expect(aimHeading).toBeVisible();
  await expect(page.getByText("ログインすると、苦手な分野からおすすめします")).toBeVisible();
  await expect(page.getByRole("link", { name: "ログイン・新規登録" }).last()).toHaveAttribute("href", "/login?next=/daily");
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 740 } });

  test("ゲスト：解いたあとも横にはみ出さない", async ({ page }) => {
    await page.goto("/daily");
    await answerWithA(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});

test.describe("ログインした人（sandbox）", () => {
  // 公開された画面には当てない（sandbox の Cognito の利用者でログインするため）
  test.skip(!!process.env.E2E_BASE_URL, "ログインを使うテストは sandbox だけで行う");

  let member: TestUser;

  test.beforeAll(async () => {
    member = await ensureTestUser("e2e-daily");
    await clearAnswerHistory(member.sub); // 記録のない人にする（毎回同じ状態から始める）
  });

  /** ログイン画面から、指定した利用者でログインし、戻り先に移動するまで待つ（modes.spec.ts と同じ） */
  async function login(page: Page, next: string) {
    await page.goto(`/login?next=${next}`);
    await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(member.email);
    await page.getByLabel("パスワード", { exact: true }).fill(member.password);
    await page.getByRole("button", { name: "サインイン" }).first().click();
    await expect(page).toHaveURL(new RegExp(next));
    await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
  }

  test("記録のない人：日替わりの案内。解くと、開き直したときとトップのカードに「今日は解きました」", async ({ page }) => {
    await login(page, "/daily");
    await expect(page.getByTestId("daily-reason")).toContainText("10問以上解くと、苦手な分野から選びます");
    await expect(page.locator("article[data-question-id]")).toHaveAttribute("data-question-id", todaysPoolQuestion());

    await answerWithA(page);
    await expect(page.getByRole("link", { name: "1問ずつで続けて解く" })).toBeVisible();

    await page.reload();
    await expect(page.getByTestId("daily-today")).toContainText("今日は解きました");

    await page.goto("/");
    await expect(page.getByTestId("daily-card-today")).toContainText("今日は解きました");
    await expect(page.getByTestId("daily-card").getByRole("link", { name: "もう一度解く" })).toBeVisible();
  });
});
