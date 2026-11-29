/*
  ================================================================
  ログインした人の通し確認（入口のマイページ。2026-11-29 docs/spec/10-multi-exam.md 9-11。sandbox のバックエンドが必要）
  ================================================================
    1. ログインすると、戻り先（/mypage）へ移り、ヘッダーが「マイページ・ログアウト」になる
    2. /mypage に、連続学習日数と、勉強している試験のカード（AWS AI）が出る（Lambda getPortalOverview の本物の結果）
    3. 表示の確かめ：Lambda の結果をサンプルのデータに差しかえて、2つの試験のカードの中身
       （合格の目安までの距離・AWS AI の注記・苦手な分野・次にやることのリンク・各試験のマイページへのリンク）を確かめる
    4. どの試験も勉強していなければ、試験を選ぶ案内が出る（これもサンプルのデータで）
    5. ログアウトすると、ヘッダーが「ログイン」に戻る

  使うもの：
    - apps/portal/amplify_outputs.json（npm run outputs:sandbox で、基本情報の sandbox のものをコピーしておく）
    - テスト用の利用者（基本情報の tests/integration/test-users.ts で、sandbox の Cognito に管理者の操作で作る）。
      AWS AI の E2E（apps/aif/tests/e2e/user.spec.ts）と同じ利用者「aif-e2e」を使います。
      その E2E で AWS AI の回を解いているので、2 で AWS AI のカードが出ます（先に AWS AI の E2E を動かしておく）。
  sandbox がないときは、このファイルのテストを飛ばします（ゲストのテスト auth.spec.ts だけで確かめられるように）。
*/
import fs from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import type { PortalOverview } from "../../../fe/shared/portal-overview";
import { ensureTestUser, type TestUser } from "../../../fe/tests/integration/test-users";

/** sandbox の接続先（なければ null。null ならテストを飛ばす） */
const outputs = (() => {
  try {
    const o = JSON.parse(fs.readFileSync("amplify_outputs.json", "utf8"));
    return o.custom?.backendType === "sandbox" ? (o as { data: { url: string } }) : null;
  } catch {
    return null;
  }
})();
test.skip(!outputs, "apps/portal/amplify_outputs.json（sandbox）がないので飛ばします");

let user: TestUser;
test.beforeAll(async () => {
  user = await ensureTestUser("aif-e2e");
});

/** 2つの試験を勉強している人のサンプル（表示の確かめ用） */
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
      weak: { label: "整列（ソート）", rate: 33 },
      next: [
        { label: "苦手な「整列（ソート）」を1問ずつ解く", href: "https://fe.study-shiken.com/single?sub=sort" },
        { label: "模擬試験 第3回を解く", href: "https://fe.study-shiken.com/mock/3" },
        { label: "間違えた問題を解き直す", href: "https://fe.study-shiken.com/single?order=wrong" },
        { label: "4つめ（出さない）", href: "https://fe.study-shiken.com/" },
      ],
    },
    {
      exam: "aif",
      answeredCount: 140,
      attemptCount: 3,
      lastStudiedAt: "2026-11-29T01:00:00.000Z",
      recentRate: 74,
      pass: { unit: "%", value: 75, target: 70 },
      weak: { label: "分野3：基盤モデルのアプリケーション", rate: 61 },
      next: [{ label: "分野3の練習を解く", href: "https://aif.study-shiken.com/sets/aif-p3-01" }],
    },
  ],
};

/**
 * getPortalOverview の結果を、渡したデータに差しかえる。
 * AppSync（GraphQL の API）への POST のうち、本文に getPortalOverview を含むものだけを横取りして、決まった答えを返します。
 *
 * @param page 画面
 * @param overview 返すデータ
 */
async function fakeOverview(page: Page, overview: PortalOverview) {
  await page.route(outputs!.data.url, async (route) => {
    if (!route.request().postData()?.includes("getPortalOverview")) return route.continue();
    await route.fulfill({ json: { data: { getPortalOverview: JSON.stringify(overview) } } });
  });
}

/** テスト用の利用者でログインして、マイページに移るまで待つ */
async function login(page: Page) {
  await page.goto("/login?next=%2Fmypage");
  await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(user.email);
  await page.getByLabel("パスワード", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "サインイン" }).first().click();
  await expect(page).toHaveURL(/\/mypage$/);
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
}

test("ログインすると、マイページに連続学習日数と、勉強している試験（AWS AI）のカードが出る。ログアウトで戻る", async ({ page }) => {
  await login(page);
  await expect(page.locator("header").getByRole("link", { name: "マイページ" })).toBeVisible();
  await expect(page.getByTestId("streak")).toContainText(/\d+日/);
  const aif = page.getByTestId("exam-card-aif");
  await expect(aif).toBeVisible();
  await expect(aif).toContainText("AWS 認定 AI プラクティショナー");
  await expect(aif).toContainText(/受験の数\d+回/);
  await expect(aif.getByRole("link", { name: /のマイページを見る$/ })).toHaveAttribute("href", "https://aif.study-shiken.com/mypage");

  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("header").getByRole("link", { name: "ログイン", exact: true })).toBeVisible();
});

test("試験のカードの中身（サンプルのデータ）：合格の目安までの距離・注記・苦手な分野・次にやること（最大3つ）", async ({ page }) => {
  await fakeOverview(page, SAMPLE);
  await login(page);
  await expect(page.getByTestId("streak")).toContainText("4日");
  await expect(page.getByTestId("streak")).toContainText("最長 9日");

  const fe = page.getByTestId("exam-card-fe");
  await expect(fe).toContainText("基本情報技術者試験 科目B");
  await expect(fe).toContainText("最後に解いた日：2026年11月28日");
  await expect(fe.getByTestId("pass")).toContainText("最近の模擬試験の得点 550点／合格ライン 600点");
  await expect(fe.getByTestId("pass")).toContainText("あと50点");
  await expect(fe.getByTestId("weak")).toContainText("整列（ソート）（正答率 33%）");
  await expect(fe.getByRole("listitem").filter({ hasText: /解く|解き直す|出さない/ })).toHaveCount(3);
  await expect(fe.getByRole("link", { name: "模擬試験 第3回を解く" })).toHaveAttribute("href", "https://fe.study-shiken.com/mock/3");
  await expect(fe.getByRole("link", { name: /のマイページを見る$/ })).toHaveAttribute("href", "https://fe.study-shiken.com/mypage");

  const aif = page.getByTestId("exam-card-aif");
  await expect(aif.getByTestId("pass")).toContainText("最近の模擬試験の正答率 75%／このサイトの目安 70%");
  await expect(aif.getByTestId("pass")).toContainText("目安を超えています");
  await expect(aif.getByTestId("pass")).toContainText("本番の 700/1000 はスケールスコアで");
});

test("どの試験もまだ勉強していなければ、試験を選ぶ案内が出る（サンプルのデータ）", async ({ page }) => {
  await fakeOverview(page, { streak: null, exams: [] });
  await login(page);
  const none = page.getByTestId("no-exams");
  await expect(none).toBeVisible();
  await expect(none.getByRole("link", { name: "基本情報技術者試験 科目B" })).toHaveAttribute("href", "https://fe.study-shiken.com");
  await expect(none.getByRole("link", { name: "AWS 認定 AI プラクティショナー" })).toHaveAttribute("href", "https://aif.study-shiken.com");
  await expect(page.getByTestId("exam-card-fe")).toHaveCount(0);
});
