/*
  ================================================================
  マイページ（M9）の通し確認（手元の API〈cf dev〉が必要）
  ================================================================
  docs/spec/03-features.md 4-2（マイページ）・4-3（受験日カウントダウン）を、本物のブラウザで確かめます。
    1. ゲスト：ログインの案内が出る。受験日はこのブラウザに保存でき、「受験日まであと○日」が出る
    2. ログインした利用者：受験の回数・模擬試験の最高点・解いた問題の数の概要と、受験日・履歴・得点の推移・
                 正答率・間違えた問題が出る。🔒の案内や「プランの状態」の欄、料金ページへのリンクは出ない。
                 受験日を保存すると「あと○日」が出て、再読み込みしても残る（サーバーに保存されている）。
                 履歴の行から、その受験の解説（出題のねらい）を開ける
    3. スマホ幅（375px）で、横にはみ出さない

  2026-11-16 に有料プランをやめたので、ログインした人ならだれでも、すべての項目を見られます
  （以前あった「無料会員には🔒と料金ページへの案内が出る」の確認はなくしました）。

  画面の文言は変わることがあるので、見出しは「受験日」「受験の履歴」などの言葉を含むか、くらいの
  ゆるさで確かめます（getByRole("heading", { name: /…/ })）。
  テスト用の利用者は、手元の API（cf dev）の D1 に作ります（tests/e2e/helpers/local-api.ts）。
*/
import { expect, test, type Page } from "@playwright/test";

import { addDays, jstDate } from "../../shared/date";
import { ensureTestUser, login as signInAs, type TestUser } from "./helpers/local-api";

/** ログインした利用者（マイページを見る人） */
let member: TestUser;

test.beforeAll(async () => {
  member = await ensureTestUser("e2e-mypage-member");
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
  // 共通のログイン画面（AuthScreen）から入力して、ログインが終わるまで待つ（tests/e2e/helpers/local-api.ts）
  await signInAs(page, user, next);
  /*
    ログイン画面の URL（/login?next=/mypage）にも戻り先の文字が含まれるので、URL だけでは
    「ログインが終わった」と言えない。ヘッダーの「ログアウト」ボタンが出るまで待つ。
  */
  // ログインできたかは、ヘッダーのログイン状態の印（data-auth）で確かめる。スマホ幅（640px 未満）では
  // ログアウトのボタンが「メニュー」の中に隠れていて見えないため（2026-11-29 スマホのデザイン）
  await expect(page.getByRole("banner")).toHaveAttribute("data-auth", "authenticated");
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
 * ログイン中の利用者で、練習 第1回（5問・時間制限なし）を、何も答えずに提出する。
 * マイページの履歴に、少なくとも1回分の受験があるようにするため。
 */
async function solvePracticeOnce(page: Page) {
  await page.goto("/fe/sets/practice-01");
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page).toHaveURL(/\/exam\//);
  await page.getByRole("button", { name: "解答終了" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "提出する" }).click();
  // ログイン中の提出は、受験ID つきの結果画面（/result/<受験ID>）に進む（ゲストは /result/guest）
  await expect(page).toHaveURL(/\/result\/(?!guest)[^/?#]+/);
}

test("ゲスト：ログインの案内が出て、受験日はこのブラウザに保存できる", async ({ page }) => {
  await page.goto("/fe/mypage");
  await expect(page.getByRole("heading", { name: /受験日/ }).first()).toBeVisible();
  // 成績はログインした人向けなので、ログインへの案内が出る
  await expect(page.locator('main a[href^="/fe/login"]').first()).toBeVisible();
  // ゲストには、成績の見出しは出ない
  await expect(page.getByRole("heading", { name: /受験の履歴/ })).toHaveCount(0);

  await saveExamDate(page, fromToday(30));
  await expect(page.locator("main")).toContainText("受験日まであと");
  await expect(page.locator("main")).toContainText(countdownText(30));

  // ゲストの受験日はブラウザ（localStorage）に保存されているので、再読み込みしても残る
  await page.reload();
  await expect(page.locator("main")).toContainText(countdownText(30));
});

test("ログインした利用者：概要・受験日・履歴・推移・正答率・間違えた問題が出て、履歴から解説を開ける", async ({ page }) => {
  // 履歴が少なくとも1回分あるように、先に練習を1回解いておく
  await login(page, member, "/mypage");
  await solvePracticeOnce(page);

  await page.goto("/fe/mypage");
  for (const name of [/受験日/, /受験の履歴/, /得点の推移/, /正答率/, /間違えた問題/]) {
    await expect(page.getByRole("heading", { name }).first()).toBeVisible();
  }
  // 概要の数字（受験の回数・模擬試験の最高点・解いた問題の数）が出る
  for (const label of ["受験の回数", "模擬試験の最高点", "解いた問題の数"]) {
    await expect(page.locator("main")).toContainText(label);
  }
  // 得点の推移・正答率・間違えた問題のまとまりに、🔒の案内は出ない（以前は無料会員に出していた）
  for (const name of [/得点の推移/, /正答率/, /間違えた問題/]) {
    await expect(page.getByRole("region", { name })).not.toContainText("🔒");
  }
  // 有料プランのころの「プランの状態」の欄・有料会員への案内・料金ページへのリンクは、もうない
  await expect(page.getByTestId("mypage-plan")).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText("有料会員");
  await expect(page.locator('main a[href="/fe/pricing"]')).toHaveCount(0);

  // 受験日を保存すると「あと○日」が出る。再読み込みしても残る（サーバーの UserSettings に保存されている）
  await saveExamDate(page, fromToday(45));
  await expect(page.locator("main")).toContainText(countdownText(45));
  await page.reload();
  await expect(page.locator("main")).toContainText(countdownText(45));

  // 履歴の行から、その受験の結果と解説（出題のねらい）を開ける（解説は getReview でサーバーから受け取る）
  const historyLink = page.locator('main a[href^="/fe/result/"]:not([href="/fe/result/guest"])').first();
  await expect(historyLink).toBeVisible();
  await historyLink.click();
  await expect(page).toHaveURL(/\/result\/(?!guest)[^/?#]+/);
  await expect(page.getByText("出題のねらい").first()).toBeVisible();
});

/*
  2026-11-27 の使いやすさの改善 C：
    ・概要のすぐ下に「次にやること」。解き直しのボタンで、1問ずつモードの「解き直し」のタブが開く
    ・並び順は「次にやること → 正答率 → 間違えた問題 → 受験の履歴」（苦手と間違いを、記録より先に）
    ・受験の履歴は、最初は新しい5回だけ。6回以上あれば「すべて表示」で残りが出る
    ・1問ずつモードの「ログインしないで試すなら」は、ログインしている人には出ない
*/
test("ログインした利用者：「次にやること」が概要の下にあり、正答率・間違えた問題が履歴より上、履歴は最初5回だけ", async ({
  page,
}) => {
  // 何も答えずに提出するので、間違えた問題（まだ克服していないもの）が必ずある
  await login(page, member, "/mypage");
  await solvePracticeOnce(page);
  await page.goto("/fe/mypage");

  const next = page.getByTestId("mypage-next");
  await expect(next).toBeVisible();
  const retry = next.getByTestId("next-action-retry");
  await expect(retry).toHaveText(/^間違えた\d+問を解き直す$/);

  // 上からの位置（y）で並び順を確かめる
  const y = async (name: RegExp) => (await page.getByRole("heading", { name }).first().boundingBox())!.y;
  const order = [await y(/次にやること/), await y(/正答率/), await y(/間違えた問題/), await y(/受験の履歴/)];
  expect([...order].sort((a, b) => a - b)).toEqual(order);

  // 受験の履歴は、最初は5回まで
  const history = page.getByTestId("attempt-history").getByRole("listitem");
  const shown = await history.count();
  expect(shown).toBeLessThanOrEqual(5);
  const more = page.getByRole("button", { name: /すべて表示（あと\d+回）/ });
  if (shown === 5 && (await more.count()) > 0) {
    await more.click();
    expect(await history.count()).toBeGreaterThan(5);
  }

  // 解き直しのボタンで、1問ずつモードの「間違えた問題を解き直す」のタブが選ばれた状態で開く
  await retry.click();
  await expect(page).toHaveURL(/\/single\?tab=retry$/);
  await expect(page.getByRole("tab", { name: "間違えた問題を解き直す" })).toHaveAttribute("aria-selected", "true");
  // ログインしている人には、ゲスト向けの「ログインしないで試すなら」は出ない
  await expect(page.getByRole("heading", { name: "ログインしないで試すなら" })).toHaveCount(0);

  /*
    ?sub= で開くと、その細かい分野だけにチェックが付いた状態になる
    （2026-12-01 から、分野・細かい分野の選択欄はチェックの枠〈data-check-tiles〉に変わった。SingleScreen.tsx）
  */
  await page.goto("/fe/single?sub=array");
  const algorithm = page.locator('[data-check-tiles="sub-algorithm"]');
  await expect(algorithm.getByRole("checkbox", { name: /^配列/ })).toBeChecked();
  await expect(algorithm.getByRole("checkbox", { name: /^リスト/ })).not.toBeChecked();
});

/**
 * 1問ずつモードで、少なくとも1問は間違えるまで解く（2026-11-30）。答えはいつも「ア」なので、どれかで不正解になる。
 * 最大10問まで解いて、間違えた問題があればそこで終える。
 *
 * @returns 解いた数
 */
async function solveSingleUntilWrong(page: Page): Promise<number> {
  await page.goto("/fe/single");
  await page.getByRole("button", { name: "開始する" }).click();
  for (let i = 1; i <= 10; i++) {
    await page.getByRole("button", { name: "ア", exact: true }).click();
    await page.getByRole("button", { name: "解答する" }).click();
    const verdict = page.getByTestId("single-verdict");
    await expect(verdict).toBeVisible();
    if ((await verdict.textContent())?.includes("不正解") || i === 10) return i;
    await page.getByRole("button", { name: "次の問題へ" }).click();
  }
  return 10;
}

/*
  1問ずつの記録（2026-11-30 開発者の依頼。docs/spec/10-multi-exam.md 9-17）
    ・1問ずつで解くと、マイページの「1問ずつの記録」に、解いた数・正答率・「◯問中」と、間違えた問題が出る
    ・「間違えた問題を解き直す」で、1問ずつモードの「はじめ」の画面が、出し方「前回間違えた問題だけ」を選んだ状態で開く
      （開いただけでは問題を読み込まない）
*/
test("ログインした利用者：1問ずつで解くと「1問ずつの記録」に出て、「間違えた問題を解き直す」で出し方が選ばれた状態になる", async ({
  page,
}) => {
  await login(page, member, "/mypage");
  await solveSingleUntilWrong(page);
  await page.goto("/fe/mypage");

  const record = page.getByTestId("single-record");
  await expect(record).toBeVisible();
  await expect(page.getByRole("heading", { name: "1問ずつの記録" })).toBeVisible();
  await expect(record.getByTestId("single-record-answered")).toHaveText(/^\d+問$/);
  await expect(record.getByTestId("single-record-rate")).toHaveText(/^\d+%$/);
  await expect(record).toContainText(/全\d+問のうち/);
  await expect(record.getByTestId("single-record-wrong-list").getByRole("listitem").first()).toContainText("最後に解いた日");

  await record.getByTestId("single-record-retry").click();
  await expect(page).toHaveURL(/\/single\?order=wrong$/);
  // はじめの画面のまま、出し方「前回間違えた問題だけ」が選ばれている（まだ問題は出ていない）
  const order = page.getByRole("group", { name: "出し方" });
  await expect(order.getByRole("radio", { name: "前回間違えた問題だけ", exact: true })).toBeChecked();
  await expect(page.getByRole("button", { name: "開始する" })).toBeVisible();
  await expect(page.getByRole("button", { name: "解答する" })).toHaveCount(0);
  // 開始すると、問題が出る（前回間違えた問題がある）
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page.getByRole("button", { name: "解答する" })).toBeVisible();
});

test("ログインした利用者：マイページの「表示の設定」で「暗い」を選ぶと、このサイトが暗い表示になり、読み直しても続く", async ({ page }) => {
  // 2026-12-14 開発者の依頼「基本情報もダークを選べるように」。前は入口のサイトに移っていて、基本情報には効かなかった
  await login(page, member, "/mypage");
  const section = page.getByTestId("mypage-display");
  await expect(section.getByRole("heading", { name: "表示の設定" })).toBeVisible();
  await section.getByRole("group", { name: "色" }).getByRole("button", { name: "暗い" }).click();
  await expect(page.locator("html")).toHaveClass(/\bis-dark\b/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bis-dark\b/);
  await page.getByTestId("mypage-display").getByRole("group", { name: "色" }).getByRole("button", { name: "明るい" }).click();
  await expect(page.locator("html")).not.toHaveClass(/\bis-dark\b/);
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 740 } });

  test("ゲストとログインした利用者のマイページが、横にはみ出さない", async ({ page }) => {
    await page.goto("/fe/mypage");
    await expect(page.getByRole("heading", { name: /受験日/ }).first()).toBeVisible();
    await expectNoOverflow(page);

    await login(page, member, "/mypage");
    await expect(page.getByRole("heading", { name: /間違えた問題/ }).first()).toBeVisible();
    // 1問ずつの記録（2026-11-30）も、横にはみ出さない
    await expect(page.getByTestId("single-record").or(page.getByTestId("single-record-empty"))).toBeVisible();
    await expectNoOverflow(page);
  });
});
