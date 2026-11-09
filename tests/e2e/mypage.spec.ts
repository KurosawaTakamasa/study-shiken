/*
  ================================================================
  マイページ（M9）の通し確認（sandbox のバックエンドが必要）
  ================================================================
  docs/spec/03-features.md 4-2（マイページ）・4-3（受験日カウントダウン）を、本物のブラウザで確かめます。
    1. ゲスト：ログインの案内が出る。受験日はこのブラウザに保存でき、「受験日まであと○日」が出る
    2. 有料会員：受験日・プラン・履歴・得点の推移・正答率・間違えた問題が出る。
                 受験日を保存すると「あと○日」が出て、再読み込みしても残る（サーバーに保存されている）。
                 履歴の行から、その受験の解説（出題のねらい）を開ける
    3. 無料会員：得点の推移などの場所に🔒と、料金ページへの案内が出る
    4. スマホ幅（375px）で、横にはみ出さない

  画面の文言は変わることがあるので、見出しは「受験日」「受験の履歴」などの言葉を含むか、くらいの
  ゆるさで確かめます（getByRole("heading", { name: /…/ })）。
  テスト用の利用者は、sandbox の Cognito に管理者の操作で作ります（tests/integration/test-users.ts）。
*/
import { expect, test, type Page } from "@playwright/test";

import { addDays, jstDate } from "../../shared/date";
import { ensureTestUser, setPremium, type TestUser } from "../integration/test-users";

let freeUser: TestUser;
let premiumUser: TestUser;

test.beforeAll(async () => {
  [freeUser, premiumUser] = await Promise.all([ensureTestUser("e2e-mypage-free"), ensureTestUser("e2e-mypage-premium")]);
  await Promise.all([setPremium(freeUser.sub, false), setPremium(premiumUser.sub, true)]);
});

test.beforeEach(async ({ page }) => {
  // 確認ダイアログ（解答終了の確認や、ページ離脱の確認）は、自動で「OK」にする
  page.on("dialog", (d) => d.accept());
});

/** 日本の今日から days 日後の日付（"YYYY-MM-DD"）。カウントダウンは日本の日付で数えるため */
function fromToday(days: number): string {
  return addDays(jstDate(new Date()), days);
}

/**
 * ログイン画面から、指定した利用者でログインし、戻り先に移動するまで待つ。
 * （スマホ幅では「ログイン中」の文字が隠れるので、「ログアウト」ボタンで確かめる）
 */
async function login(page: Page, user: TestUser, next: string) {
  await page.goto(`/login?next=${next}`);
  await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(user.email);
  await page.getByLabel("パスワード", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "サインイン" }).first().click();
  /*
    ログイン画面の URL（/login?next=/mypage）にも戻り先の文字が含まれるので、URL だけでは
    「ログインが終わった」と言えない。ヘッダーの「ログアウト」ボタンが出るまで待つ。
  */
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`^[^?]*${next}`));
}

/** 横にはみ出していない（横スクロールが出ていない）こと */
async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
}

/** 受験日の入力欄（type="date"）に日付を入れて、保存ボタンを押す */
async function saveExamDate(page: Page, date: string) {
  const input = page.locator('main input[type="date"]').first();
  await input.fill(date);
  await page.locator("main").getByRole("button", { name: /保存/ }).first().click();
}

/** 「受験日まであと○日」の表示（数字と「日」のあいだの空白や改行は気にしない） */
function countdownText(days: number): RegExp {
  return new RegExp(`あと\\s*${days}\\s*日`);
}

/**
 * ログイン中の利用者で、練習 第1回（無料・5問・時間制限なし）を、何も答えずに提出する。
 * マイページの履歴に、少なくとも1回分の受験があるようにするため。
 */
async function solvePracticeOnce(page: Page) {
  await page.goto("/sets/practice-01");
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page).toHaveURL(/\/exam\//);
  await page.getByRole("button", { name: "解答終了" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "提出する" }).click();
  // ログイン中の提出は、受験ID つきの結果画面（/result/<受験ID>）に進む（ゲストは /result/guest）
  await expect(page).toHaveURL(/\/result\/(?!guest)[^/?#]+/);
}

test("ゲスト：ログインの案内が出て、受験日はこのブラウザに保存できる", async ({ page }) => {
  await page.goto("/mypage");
  await expect(page.getByRole("heading", { name: /受験日/ }).first()).toBeVisible();
  // 成績はログインした人向けなので、ログインへの案内が出る
  await expect(page.locator('main a[href^="/login"]').first()).toBeVisible();
  // ゲストには、成績の見出しは出ない
  await expect(page.getByRole("heading", { name: /受験の履歴/ })).toHaveCount(0);

  await saveExamDate(page, fromToday(30));
  await expect(page.locator("main")).toContainText("受験日まであと");
  await expect(page.locator("main")).toContainText(countdownText(30));

  // ゲストの受験日はブラウザ（localStorage）に保存されているので、再読み込みしても残る
  await page.reload();
  await expect(page.locator("main")).toContainText(countdownText(30));
});

test("有料会員：受験日・プラン・履歴・推移・正答率・間違えた問題が出て、履歴から解説を開ける", async ({ page }) => {
  // 履歴が少なくとも1回分あるように、先に練習を1回解いておく
  await login(page, premiumUser, "/mypage");
  await solvePracticeOnce(page);

  await page.goto("/mypage");
  for (const name of [/受験日/, /プラン/, /受験の履歴/, /得点の推移/, /正答率/, /間違えた問題/]) {
    await expect(page.getByRole("heading", { name }).first()).toBeVisible();
  }
  // 有料会員には🔒の案内（有料会員になると…）は出ない
  await expect(page.locator("main")).not.toContainText("有料会員になると");

  // 受験日を保存すると「あと○日」が出る。再読み込みしても残る（サーバーの UserSettings に保存されている）
  await saveExamDate(page, fromToday(45));
  await expect(page.locator("main")).toContainText(countdownText(45));
  await page.reload();
  await expect(page.locator("main")).toContainText(countdownText(45));

  // 履歴の行から、その受験の結果と解説（出題のねらい）を開ける（解説は getReview でサーバーから受け取る）
  const historyLink = page.locator('main a[href^="/result/"]:not([href="/result/guest"])').first();
  await expect(historyLink).toBeVisible();
  await historyLink.click();
  await expect(page).toHaveURL(/\/result\/(?!guest)[^/?#]+/);
  await expect(page.getByText("出題のねらい").first()).toBeVisible();
});

test("無料会員：得点の推移・正答率・間違えた問題の場所に、🔒と料金ページへの案内が出る", async ({ page }) => {
  await login(page, freeUser, "/mypage");
  await expect(page.getByRole("heading", { name: /受験の履歴/ }).first()).toBeVisible();

  for (const name of [/得点の推移/, /正答率/, /間違えた問題/]) {
    // 見出しで名前を付けたまとまり（section の aria-labelledby）ごとに確かめる
    const region = page.getByRole("region", { name });
    await expect(region).toContainText("🔒");
    await expect(region.locator('a[href="/pricing"]')).toBeVisible();
  }
  // 得点の推移のグラフ（role="img"）は、無料会員には出ない
  await expect(page.getByRole("region", { name: /得点の推移/ }).getByRole("img")).toHaveCount(0);
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 740 } });

  test("ゲストと有料会員のマイページが、横にはみ出さない", async ({ page }) => {
    await page.goto("/mypage");
    await expect(page.getByRole("heading", { name: /受験日/ }).first()).toBeVisible();
    await expectNoOverflow(page);

    await login(page, premiumUser, "/mypage");
    await expect(page.getByRole("heading", { name: /間違えた問題/ }).first()).toBeVisible();
    await expectNoOverflow(page);
  });
});
