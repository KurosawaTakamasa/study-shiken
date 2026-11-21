/*
  ================================================================
  学習日記（M15）の通し確認（ログインのテストは sandbox のバックエンドが必要）
  ================================================================
  docs/spec/03-features.md 11章を、本物のブラウザで確かめます。
    1. ゲスト：マイページの「学習日記」の欄に、ログインの案内だけが出る（入力欄は出ない）。
       axe（アクセシビリティの自動検査）で serious・critical の問題がない。375px で横にはみ出さない
    2. ログインした利用者：
       - 今日の日記（30分・◎・メモに <b>太字</b>）を書くと「保存しました」と出て、再読み込みしても残る。
         メモは HTML として読まれず、文字のまま出る。カレンダーの今日に「日記あり」が付く
       - カレンダーで前の日を選んで書き、書き直せる
       - 1問ずつモードで1問解くと、今日の自動の記録の「解いた問題」が1増える
       - 結果画面の「日記に書く」から、その日が開いた日記の欄へ移る
       - 375px で横にはみ出さない

  ■ ゲストのテストは、sandbox がなくても通るようにしています
    ログインのテストに要る利用者（ensureTestUser）は、AWS の管理者の権限で sandbox の Cognito に作るので、
    ゲストのテストと同じ場所（ファイルの一番外の beforeAll）で作ると、AWS に入れないときにゲストのテストまで落ちます。
    そこで、利用者を作る beforeAll は「ログインした利用者」の describe の中にだけ置いています。

  毎回「まだ日記を書いていない」状態から始めるため、テストの前に、この利用者の今日と昨日の日記を、
  管理者の権限で消します（テスト用の利用者は tests/integration/test-users.ts）。
*/
import AxeBuilder from "@axe-core/playwright";
import { DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { expect, test, type Page } from "@playwright/test";

import { addDays, jstDate } from "../../shared/date";
import { diaryId } from "../../shared/study-diary";
import { adminDdb, ensureTestUser, sandboxTables, type TestUser } from "../integration/test-users";

/** 横にはみ出していない（横スクロールが出ていない）こと */
async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
}

// ---------------------------------------------------------------
// ゲスト（sandbox がなくても通る）
// ---------------------------------------------------------------

test("ゲスト：学習日記の欄に、ログインの案内だけが出る", async ({ page }) => {
  await page.goto("/mypage");
  const diary = page.getByTestId("study-diary");
  await expect(diary.getByRole("heading", { name: "学習日記" })).toBeVisible();
  await expect(page.getByTestId("study-diary-login")).toContainText("ログインすると、学習日記を書けます");
  await expect(diary.getByRole("link", { name: "ログイン・新規登録" })).toHaveAttribute("href", "/login?next=/mypage");
  // ゲストには、入力欄もカレンダーも出さない（書いても保存できないため）
  await expect(diary.locator("textarea")).toHaveCount(0);
  await expect(page.getByTestId("diary-calendar")).toHaveCount(0);
});

test("ゲスト：マイページに、axe の serious・critical の問題がない", async ({ page }) => {
  await page.goto("/mypage");
  await expect(page.getByTestId("study-diary-login")).toBeVisible();
  // 題名（<title>）は画面の本体のあとから入ることがあるので、入るまで待つ（a11y.spec.ts と同じ理由）
  await expect(page).toHaveTitle(/.+/);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
    .analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}（${v.impact}・${v.nodes.length}件）：${v.help}`)).toEqual([]);
});

test.describe("ゲスト・スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 740 } });

  test("学習日記の案内が出ても、マイページが横にはみ出さない", async ({ page }) => {
    await page.goto("/mypage");
    await expect(page.getByTestId("study-diary-login")).toBeVisible();
    await expectNoOverflow(page);
  });
});

// ---------------------------------------------------------------
// ログインした利用者（sandbox が必要）
// ---------------------------------------------------------------

test.describe("ログインした利用者", () => {
  /** 日記を書く利用者 */
  let member: TestUser;

  test.beforeAll(async () => {
    member = await ensureTestUser("e2e-diary-member");
  });

  test.beforeEach(async ({ page }) => {
    // 確認ダイアログ（解答終了の確認など）は、自動で「OK」にする
    page.on("dialog", (d) => d.accept());
    await resetDiary(member.sub);
  });

  /** この利用者の今日と昨日の日記を消して、まだ書いていない状態にする（テストで書くのはこの2日だけ） */
  async function resetDiary(sub: string) {
    const { ddb } = adminDdb();
    const table = sandboxTables(["StudyDiary"]).StudyDiary;
    const today = jstDate(new Date());
    for (const date of [today, addDays(today, -1)]) {
      await ddb.send(new DeleteCommand({ TableName: table, Key: { id: diaryId(sub, date) } }));
    }
  }

  /** ログイン画面から、指定した利用者でログインし、戻り先に移動するまで待つ（mypage.spec.ts と同じ手順） */
  async function login(page: Page, user: TestUser, next: string) {
    await page.goto(`/login?next=${next}`);
    await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(user.email);
    await page.getByLabel("パスワード", { exact: true }).fill(user.password);
    await page.getByRole("button", { name: "サインイン" }).first().click();
    await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
  }

  /** カレンダーの、その日のボタン */
  function dayButton(page: Page, date: string) {
    return page.getByTestId("diary-calendar").locator(`button[data-date="${date}"]`);
  }

  /** 選んでいる日の自動の記録から、「解いた問題」の数を読む（まだ解いていなければ 0） */
  async function answeredCount(page: Page): Promise<number> {
    const text = (await page.getByTestId("diary-auto-record").textContent()) ?? "";
    const m = text.match(/解いた問題\s*(\d+)\s*問/);
    return m ? Number(m[1]) : 0;
  }

  test("今日の日記を書くと保存され、再読み込みしても残る。メモは文字のまま出る", async ({ page }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    const day = page.getByTestId("diary-day");
    await expect(day.getByRole("heading", { name: "今日の日記を書く" })).toBeVisible();

    await day.getByLabel("勉強した時間").fill("30");
    await day.getByRole("button", { name: "◎ よくできた" }).click();
    await expect(day.getByRole("button", { name: "◎ よくできた" })).toHaveAttribute("aria-pressed", "true");
    await day.getByLabel("メモ").fill("<b>太字</b>\n2行目");
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(page.getByTestId("diary-status")).toContainText("保存しました");

    // 再読み込みしても残る（サーバーに保存されている）
    await page.reload();
    const memo = page.getByTestId("diary-view-memo");
    await expect(memo).toContainText("<b>太字</b>");
    // HTML として読まれていない（<b> の要素ができていない）
    await expect(memo.locator("b")).toHaveCount(0);
    await expect(page.getByTestId("diary-view")).toContainText("30分");
    await expect(page.getByTestId("diary-view")).toContainText("◎ よくできた");

    // カレンダーの今日に「日記あり」
    const today = jstDate(new Date());
    await expect(dayButton(page, today)).toHaveAttribute("aria-label", /日記あり/);
  });

  test("カレンダーで前の日を選んで書き、書き直せる", async ({ page }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    const yesterday = addDays(jstDate(new Date()), -1);

    // 昨日が先月なら、カレンダーを前の月にしてから選ぶ
    if (yesterday.slice(0, 7) !== jstDate(new Date()).slice(0, 7)) {
      await page.getByRole("button", { name: "前の月" }).click();
    }
    await dayButton(page, yesterday).click();
    await expect(dayButton(page, yesterday)).toHaveAttribute("aria-pressed", "true");

    const day = page.getByTestId("diary-day");
    await expect(day.getByRole("heading", { name: /の日記$/ })).toBeVisible();
    await day.getByLabel("勉強した時間").fill("45");
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(page.getByTestId("diary-status")).toContainText("保存しました");
    await expect(page.getByTestId("diary-view")).toContainText("45分");

    // 書き直す
    await day.getByRole("button", { name: "書き直す" }).click();
    await day.getByLabel("勉強した時間").fill("60");
    await day.getByRole("button", { name: "△ むずかしかった" }).click();
    await day.getByRole("button", { name: "保存する" }).click();
    await expect(page.getByTestId("diary-view")).toContainText("1時間");
    await expect(page.getByTestId("diary-view")).toContainText("△ むずかしかった");
    await expect(dayButton(page, yesterday)).toHaveAttribute("aria-label", /日記あり/);
  });

  test("1問ずつモードで1問解くと、今日の自動の記録が1問増える", async ({ page }) => {
    await login(page, member, "/mypage");
    await page.goto("/mypage");
    await expect(page.getByTestId("diary-auto-record")).toBeVisible();
    const before = await answeredCount(page);

    await page.goto("/single");
    await page.getByRole("button", { name: "開始する" }).click();
    await page.getByRole("button", { name: "ア", exact: true }).click();
    await page.getByRole("button", { name: "解答する" }).click();
    await expect(page.getByTestId("single-verdict")).toContainText(/正解です|不正解です/);

    await page.goto("/mypage");
    await expect(page.getByTestId("diary-auto-record")).toBeVisible();
    // expect.poll ＝ 値が期待どおりになるまで、関数を何回か呼び直して待つ（読み込みの途中で比べないように）
    await expect.poll(() => answeredCount(page)).toBe(before + 1);
  });

  test("結果画面の「日記に書く」から、その日が開いた日記の欄へ移る", async ({ page }) => {
    await login(page, member, "/mypage");
    // 練習 第1回を、何も答えずに提出する（mypage.spec.ts の solvePracticeOnce と同じ手順）
    await page.goto("/sets/practice-01");
    await page.getByRole("button", { name: "開始する" }).click();
    await expect(page).toHaveURL(/\/exam\//);
    await page.getByRole("button", { name: "解答終了" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "提出する" }).click();
    await expect(page).toHaveURL(/\/result\/(?!guest)[^/?#]+/);

    await page.getByTestId("result-diary-link").click();
    const today = jstDate(new Date());
    await expect(page).toHaveURL(new RegExp(`/mypage\\?diaryDate=${today}#study-diary`));
    const heading = page.getByTestId("diary-day").getByRole("heading", { name: "今日の日記を書く" });
    await expect(heading).toBeVisible();
    await expect(heading).toBeInViewport();
  });

  test.describe("スマホ幅（375px）", () => {
    test.use({ viewport: { width: 375, height: 740 } });

    test("日記の欄とカレンダーが、横にはみ出さない", async ({ page }) => {
      await login(page, member, "/mypage");
      await page.goto("/mypage");
      await expect(page.getByTestId("diary-day")).toBeVisible();
      await expect(page.getByTestId("diary-calendar")).toBeVisible();
      await expectNoOverflow(page);
      await page.getByTestId("study-diary").screenshot({ path: "test-results/diary-375.png" });
    });
  });
});
