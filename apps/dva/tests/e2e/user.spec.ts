/*
  ================================================================
  ログインした人の通し確認（AWS 認定 CLF・SAA・DVA で共通の中身。手元の API か dev の API が必要）
  ================================================================
    1. 画面からログイン → ゲストでは解けない回（分野1の練習 第2回）を解いて提出 → 「記録に残りました」
       → マイページに受験の履歴・分野別の正答率が出る → 履歴から見直し（/result/…）を開ける
    2. 途中で読み込み直しても、「続きから再開する」で続けられる
    3. 1問ずつ：分野を選んで開始し、解くと正解と解説が出て、終了すると結果が出る。マイページの「1問ずつの記録」に入る
    4. ログアウトすると、マイページはログインの案内になる
  テスト用の利用者は global-setup.ts が用意し、1回だけログインした印（cookie）を使い回します（local-user.ts の説明）。
*/
import { expect, test, type Page } from "@playwright/test";

import { EXAM, HAS_SETS } from "./exam";
import { answerAllAndSubmit, answerCurrent } from "./helpers";
import { AUTH_STATE_FILE, e2eUser } from "./local-user";

test.use({ storageState: AUTH_STATE_FILE });

/**
 * ログインした状態（storageState）で next の画面を開き、ヘッダーがログイン中の形になるまで待つ。
 *
 * @param page ブラウザのページ
 * @param next 開く画面
 */
async function login(page: Page, next: string) {
  await page.goto(`/dva/login?next=${encodeURIComponent(next)}`);
  await expect(page).toHaveURL(new RegExp(`${next.replace(/[?]/g, "\\?")}$`));
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
}

test("画面からログインして、ゲストでは解けない回を解くと、記録に残り、マイページと見直しに出る", async ({ page }) => {
  // 問題と回ができるまで（exam.ts の HAS_SETS）は、解く通し確認を飛ばす（2026-12-21。docs/spec/25-aws-dva.md）
  test.skip(!HAS_SETS, "回がまだない（問題を変換して回を組むまで）");
  const user = e2eUser();
  await page.context().clearCookies();
  await page.goto(`/dva/login?next=%2Fsets%2F${EXAM}-p1-02`);
  await page.getByLabel("メールアドレス", { exact: true }).fill(user.email);
  await page.getByLabel("パスワード", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "ログイン", exact: true }).click();

  await expect(page).toHaveURL(new RegExp(`/sets/${EXAM}-p1-02$`));
  await expect(page.getByTestId("record-note")).toHaveText("ログイン中です。結果は記録に残ります。");
  await page.getByRole("button", { name: /練習を始める|最初から始める/ }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  await answerAllAndSubmit(page, 10);
  await expect(page.getByTestId("save-note")).toContainText("記録に残りました");
  const rate = (await page.getByTestId("score-rate").textContent())!;

  await page.getByRole("link", { name: "マイページで成績を見る" }).click();
  await expect(page.getByTestId("mypage")).toBeVisible();
  const first = page.getByTestId("history").getByRole("listitem").first();
  await expect(first).toContainText("分野1の練習 第2回");
  await expect(first).toContainText(rate);
  await expect(page.getByText(/分野1：/).first()).toBeVisible();

  // 履歴から見直しを開ける（本人の受験だけ。API が確かめる）
  await page.getByTestId("history").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/result\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("分野1の練習 第2回 の見直し");
  /*
    数えるのは、いま見えているページ（main:visible）の中だけ。Next.js 16 は、前に開いたページ（ここでは解いた回のページ）を
    画面の外に隠して残しておく（Activity）ので、ページ全体で数えると、前のページの解説の欄も数えてしまうため。
  */
  await expect(page.locator("main:visible").getByTestId("answer-sections")).toHaveCount(10);
});

test("途中で読み込み直しても、続きから再開できる", async ({ page }) => {
  // 問題と回ができるまで（exam.ts の HAS_SETS）は、解く通し確認を飛ばす（2026-12-21。docs/spec/25-aws-dva.md）
  test.skip(!HAS_SETS, "回がまだない（問題を変換して回を組むまで）");
  await login(page, `/sets/${EXAM}-p2-02`);
  await page.getByRole("button", { name: /練習を始める|最初から始める/ }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  await answerCurrent(page);
  await expect(page.getByTestId("answered-count")).toHaveText("解答済み 1 / 10");
  await page.waitForTimeout(3000); // 途中保存（選んでから 1.5 秒後）の通信が終わるのを待つ
  await page.reload();
  await expect(page.getByTestId("resume")).toContainText("解答済み 1 / 10 問");
  await page.getByRole("button", { name: "続きから再開する" }).click();
  await expect(page.getByTestId("answered-count")).toHaveText("解答済み 1 / 10");
});

test("1問ずつ：分野を選んで解くと正解と解説が出て、終了すると結果が出て、マイページの記録に入る", async ({ page }) => {
  // 問題と回ができるまで（exam.ts の HAS_SETS）は、解く通し確認を飛ばす（2026-12-21。docs/spec/25-aws-dva.md）
  test.skip(!HAS_SETS, "回がまだない（問題を変換して回を組むまで）");
  await login(page, "/single");
  await expect(page.getByTestId("single-setup")).toBeVisible();
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  await answerCurrent(page);
  await page.getByRole("button", { name: "解答する" }).click();
  await expect(page.getByTestId("single-result")).toBeVisible();
  await expect(page.getByTestId("single-result").getByTestId("answer-sections")).toBeVisible();
  await page.getByRole("button", { name: "終了する" }).click();
  await expect(page.getByTestId("single-summary-stats")).toContainText("1問");
  await page.goto("/dva/mypage");
  await expect(page.getByTestId("single-record")).toBeVisible();
});

test("ログアウトすると、マイページはログインの案内になる", async ({ page }) => {
  await login(page, "/mypage");
  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page.getByRole("banner").getByRole("link", { name: "ログイン", exact: true })).toBeVisible();
  await page.goto("/dva/mypage");
  await expect(page.getByTestId("mypage-login")).toBeVisible();
});
