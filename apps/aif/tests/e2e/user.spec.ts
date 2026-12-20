/*
  ================================================================
  ログインした人の通し確認（AWS AI。MX-7 後半。手元の API が必要）
  ================================================================
  ログイン → ゲストでは解けない回（分野1の練習 第2回）を開始 → 全問に答えて提出 → 「記録に残りました」
  → マイページに受験の履歴と分野別の正答率が出る → ログアウト、の流れを確かめます。
  2026-11-29 に、続きから再開・過去の受験の見直し・1問ずつのモードの流れを足しました。
  2026-11-30 に、マイページの「1問ずつの記録」と、そこから「間違えた問題を解き直す」で開く流れを足しました。

  使うもの（Cloudflare 移行の CF-6 で変えた）：
    - 手元の API（apps/api で npm run dev ＝ cf dev。http://localhost:8787）。playwright.config.ts の webServer が、
      動いていなければ動かし、動いていればそれを使う
    - テスト用の利用者（packages/ui/src/testing/local-user.ts の ensureLocalUser で、global-setup.ts が手元の API に作る。
      メールアドレスの確認は、動いている cf dev の中で手元の D1 を書き換えて済ませる。本番・dev の D1 には触らない）
  以前は、基本情報の sandbox（AWS）の amplify_outputs.json と Cognito の利用者が要り、なければ飛ばしていましたが、
  今は手元だけで流せるので、飛ばさずにいつも流します。
*/
import { expect, test, type Page } from "@playwright/test";

import { AUTH_STATE_FILE, e2eUser, type LocalTestUser } from "./local-user";

/*
  テスト用の利用者は、global-setup.ts が手元の API に用意し、1回だけログインして、ログインの印（cookie）を AUTH_STATE_FILE に書いています。
  storageState ＝ ブラウザを開くときに、書いておいた cookie などを読み込ませる設定。これで、どのテストもログインした状態で始まります。
  画面からログインするところを確かめるテストだけは、cookie を消してから（clearCookies）画面でログインします。
  毎回画面からログインしないのは、API のログインの回数の制限（1分に10回）にかからないようにするためです（global-setup.ts の説明）。
*/
test.use({ storageState: AUTH_STATE_FILE });

let user: LocalTestUser;
test.beforeAll(() => {
  user = e2eUser();
});

/** 今の問題に、決められた数だけ選択肢を選ぶ（guest.spec.ts と同じ） */
async function answerCurrent(page: Page) {
  // 問題が出るのを待ってから「◯つ選択」を数える（count() は待たないので、読み込みの途中だと 0 になり、1つしか選ばないことがあった）
  await expect(page.getByTestId("question").getByRole("button").first()).toBeVisible();
  const note = page.getByTestId("multi-note");
  const need = (await note.count()) > 0 ? Number((await note.textContent())?.match(/（(\d)つ選択）/)?.[1] ?? 1) : 1;
  const choices = page.getByTestId("question").getByRole("button", { pressed: false });
  for (let i = 0; i < need; i++) await choices.first().click();
}

/*
  ログイン画面（共通の AuthScreen。packages/ui/src/AuthScreen.tsx）に入力して、ログインのボタンを押す。
  「パスワード」は、ほかに「パスワードを忘れた方」などもあるので exact: true で探す。
  「ログイン」はタブ（role="tab"）とボタン（role="button"）の両方にあるので、役割で分ける（ヘッダーの「ログイン」はリンク）。
*/
async function fillLogin(page: Page) {
  await page.getByLabel("メールアドレス", { exact: true }).fill(user.email);
  await page.getByLabel("パスワード", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
}

/**
 * ログインした状態（storageState）で next の画面を開き、ヘッダーがログイン中の形になるまで待つ。
 * ログイン画面を通るので、「ログイン中なら、すぐに戻り先へ移る」動き（LoginScreen.tsx）も毎回確かめられる。
 */
async function login(page: Page, next: string) {
  await page.goto(`/aif/login?next=${encodeURIComponent(next)}`);
  await expect(page).toHaveURL(new RegExp(`${next.replace(/[?]/g, "\\?")}$`));
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
}

test("ログインして、ゲストでは解けない回を解いて提出すると、記録に残り、マイページに出る", async ({ page }) => {
  // ログイン（共通のログイン画面 AuthScreen）。画面からのログインを確かめるので、使い回しのログインの印を消してから入る
  await page.context().clearCookies();
  await page.goto("/aif/login?next=%2Fsets%2Faif-p1-02");
  await fillLogin(page);

  // 戻り先（分野1の練習 第2回）に移動し、ヘッダーがログイン中の形になる
  await expect(page).toHaveURL(/\/sets\/aif-p1-02$/);
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
  await expect(page.getByTestId("record-note")).toHaveText("ログイン中です。結果は記録に残ります。");

  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  for (let i = 0; i < 10; i++) {
    await answerCurrent(page);
    if (i < 9) await page.getByRole("button", { name: "次へ" }).click();
  }
  await page.getByRole("button", { name: "提出する", exact: true }).click();
  await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
  await expect(page.getByTestId("result")).toBeVisible();
  await expect(page.getByTestId("save-note")).toContainText("記録に残りました");
  const rate = (await page.getByTestId("score-rate").textContent())!;

  // マイページ：受験の履歴のいちばん上に、今の回と同じ正答率が出る。分野1の正答率も出る
  await page.getByRole("link", { name: "マイページで成績を見る" }).click();
  await expect(page.getByTestId("mypage")).toBeVisible();
  const first = page.getByTestId("history").getByRole("listitem").first();
  await expect(first).toContainText("分野1の練習 第2回");
  await expect(first).toContainText(rate);
  await expect(page.getByText(/分野1：/).first()).toBeVisible();

  // ログアウトすると、マイページはログインの案内になる
  await page.getByRole("button", { name: "ログアウト" }).click();
  // ヘッダー（banner）の中で探す（ログアウト後のトップには、「あなたの欄」の「ログイン」のボタンもあるため。2026-12-06）
  await expect(page.getByRole("banner").getByRole("link", { name: "ログイン", exact: true })).toBeVisible();
  await page.goto("/aif/mypage");
  await expect(page.getByTestId("mypage-login")).toBeVisible();
});

test("途中で画面を閉じても、続きから再開でき、マイページの履歴から見直しを開ける", async ({ page }) => {
  await login(page, "/sets/aif-p2-02");
  await expect(page).toHaveURL(/\/sets\/aif-p2-02$/);
  // 前のテストの続きが残っていても、ここでは新しく始める
  await page.getByRole("button", { name: /練習を始める|最初から始める/ }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  await answerCurrent(page);
  await expect(page.getByTestId("answered-count")).toHaveText("解答済み 1 / 10");
  await page.waitForTimeout(3000); // 途中保存（選んでから 1.5 秒後）の通信が終わるのを待つ

  // 開き直すと「続きから再開する」が出て、押すと解答済み 1 問のまま再開する
  await page.reload();
  await expect(page.getByTestId("resume")).toContainText("解答済み 1 / 10 問");
  await page.getByRole("button", { name: "続きから再開する" }).click();
  await expect(page.getByTestId("answered-count")).toHaveText("解答済み 1 / 10");

  // 提出して、マイページの履歴のいちばん上から見直しを開く
  await page.getByRole("button", { name: "提出する", exact: true }).click();
  await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
  await expect(page.getByTestId("save-note")).toContainText("記録に残りました");
  await page.goto("/aif/mypage");
  await page.getByTestId("history").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/result\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("分野2の練習 第2回 の見直し");
  await expect(page.getByText(/^(◯ 正解|× 不正解)$/)).toHaveCount(10);
  // 解説の「正解」の欄に、あなたの答えが出る（2026-12-01 から「あなたの答え：」の言い方。AnswerSections）
  await expect(page.getByText(/あなたの答え：/).first()).toBeAttached();
});

test("1問ずつ：分野を選んで開始し、解くとすぐに正解と解説が出て、終了すると正答率と解いた問題の一覧が出る", async ({ page }) => {
  await login(page, "/single");
  // はじめの画面：開いただけでは問題を読み込まない（2026-11-29 に、開始ボタンで始める流れにした）
  await expect(page.getByTestId("single-setup")).toBeVisible();
  await expect(page.getByTestId("question")).toHaveCount(0);
  /*
    分野はチェックの枠（2026-12-01。はじめは全部にチェック）。「すべて外す」と開始できず、理由が文で出る。
    そのあと分野5だけにチェックを付けて始める
  */
  const domains = page.locator('[data-check-tiles="domains"]');
  await expect(domains.getByText(/\d+問/).first()).toBeVisible(); // 各分野の問題数が出ている
  await domains.getByRole("button", { name: "すべて外す" }).click();
  await expect(page.getByRole("button", { name: "開始する" })).toBeDisabled();
  await expect(page.getByTestId("single-start-reason")).toContainText("分野を1つ以上選ぶ");
  await domains.getByRole("checkbox", { name: /分野5/ }).check();
  await page.getByRole("button", { name: "開始する" }).click();

  // 解いている画面：上の帯に条件と数が出る
  await expect(page.getByTestId("single-bar")).toContainText("分野5：");
  await expect(page.getByTestId("single-counts")).toHaveText("この回で解いた数 0問・正解 0問");
  await expect(page.getByTestId("question").getByText(/^分野5：/)).toBeVisible();
  const first = await page.getByTestId("question").locator("p.whitespace-pre-wrap").first().textContent();
  await answerCurrent(page);
  await page.getByRole("button", { name: "解答する" }).click();
  await expect(page.getByTestId("single-result")).toContainText(/正解：/);
  // 答えたあとは「分類」「正解」「解説」の見出しで区切られている（2026-12-01）
  const sections = page.getByTestId("answer-sections");
  for (const name of ["分類", "正解", "解説"]) {
    await expect(sections.getByRole("heading", { name, exact: true })).toBeVisible();
  }
  await expect(sections.locator('[data-expl-section="classification"]')).toContainText("分野5：");
  await expect(sections.locator('[data-expl-section="answer"]')).toContainText(/あなたの答え：.+（(正解|不正解)）/);
  await expect(page.getByTestId("single-counts")).toContainText("この回で解いた数 1問");
  await page.getByRole("button", { name: "次の問題へ" }).click();
  await expect(page.getByTestId("single-result")).toHaveCount(0);
  await expect(page.getByTestId("question").locator("p.whitespace-pre-wrap").first()).not.toHaveText(first!);
  // 2問めも解く
  await answerCurrent(page);
  await page.getByRole("button", { name: "解答する" }).click();
  await expect(page.getByTestId("single-counts")).toContainText("この回で解いた数 2問");

  // 終了：解いた数・正答率と、解いた問題の一覧（2問）が出る
  await page.getByRole("button", { name: "終了する" }).click();
  const stats = page.getByTestId("single-summary-stats");
  await expect(stats).toContainText("解いた数2問");
  await expect(stats).toContainText(/正答率(0|50|100)%/);
  await expect(page.getByTestId("single-log").locator("li")).toHaveCount(2);
  await expect(page.getByTestId("single-log").locator("li").first()).toContainText(/分野5.*正解：/);

  // 同じ条件で続ける：はじめの画面を飛ばして、回の記録は0から
  await page.getByRole("button", { name: "同じ条件で続ける" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  await expect(page.getByTestId("single-counts")).toHaveText("この回で解いた数 0問・正解 0問");
  await expect(page.getByTestId("single-bar")).toContainText("分野5：");
});

test("1問ずつ：出し方（ランダム・未解答だけ・間違えた問題だけ）を選べ、1問も解かずに終了するとその旨が出る（2026-11-29）", async ({ page }) => {
  await login(page, "/single");
  const orders = page.getByTestId("single-setup").getByRole("radio");
  await expect(orders).toHaveCount(4);
  await expect(page.getByRole("radio", { name: /おすすめ順/ })).toBeChecked();

  // 未解答だけ：問題が出る（439問あるので、テスト用の利用者にも未解答の問題が残っている）
  await page.getByRole("radio", { name: /未解答の問題だけ/ }).check();
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  await expect(page.getByTestId("single-bar")).toContainText("未解答の問題だけ");
  // 1問も解かずに終了 → その旨が出る
  await page.getByRole("button", { name: "終了する" }).click();
  await expect(page.getByTestId("single-summary-empty")).toBeVisible();

  // 条件を変える → ランダム：問題が出る
  await page.getByRole("button", { name: "条件を変える" }).click();
  await page.getByRole("radio", { name: /ランダム/ }).check();
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page.getByTestId("question")).toBeVisible();

  // 間違えた問題だけ：問題か、「前に間違えた問題はありません」の案内（終了する・条件を変えるつき）のどちらかが出る
  await page.getByRole("button", { name: "終了する" }).click();
  await page.getByRole("button", { name: "条件を変える" }).click();
  await page.getByRole("radio", { name: /間違えた問題だけ/ }).check();
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page.getByTestId("question").or(page.getByTestId("single-empty"))).toBeVisible();
});

test("1問ずつで解くと、マイページの「1問ずつの記録」に出て、「間違えた問題を解き直す」で出し方が選ばれた状態になる（2026-11-30）", async ({ page }) => {
  await login(page, "/single");
  await page.getByRole("button", { name: "開始する" }).click();
  // 間違えるまで解く（いつも先頭から選ぶので、どれかで不正解になる。最大10問）
  for (let i = 1; i <= 10; i++) {
    await answerCurrent(page);
    await page.getByRole("button", { name: "解答する" }).click();
    const result = page.getByTestId("single-result");
    await expect(result).toBeVisible();
    if ((await result.textContent())?.includes("× 不正解") || i === 10) break;
    await page.getByRole("button", { name: "次の問題へ" }).click();
  }

  await page.goto("/aif/mypage");
  const record = page.getByTestId("single-record");
  await expect(record).toBeVisible();
  await expect(record.getByRole("heading", { name: "1問ずつの記録" })).toBeVisible();
  await expect(record.getByTestId("single-record-answered")).toHaveText(/^\d+問$/);
  await expect(record.getByTestId("single-record-rate")).toHaveText(/^\d+%$/);
  await expect(record).toContainText(/全\d+問のうち/);
  await expect(record.getByTestId("single-record-wrong-list").getByRole("listitem").first()).toContainText("最後に解いた日");

  await record.getByTestId("single-record-retry").click();
  await expect(page).toHaveURL(/\/single\?order=wrong$/);
  // はじめの画面のまま、出し方「間違えた問題だけ」が選ばれている（開いただけでは問題を読み込まない）
  await expect(page.getByTestId("single-setup")).toBeVisible();
  await expect(page.getByRole("radio", { name: /間違えた問題だけ/ })).toBeChecked();
  await expect(page.getByTestId("question")).toHaveCount(0);
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
});

test("スマホ幅（375px）：マイページの「1問ずつの記録」が、横にはみ出さない（2026-11-30）", async ({ page }) => {
  // ログインは広い画面で行う（スマホ幅では「ログアウト」のボタンがメニューの中に隠れ、login の確かめ方が使えないため）
  await login(page, "/mypage");
  await page.setViewportSize({ width: 375, height: 740 });
  await expect(page.getByTestId("single-record")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test("ログインのあとの戻り先に外のサイト（//・タブ入り）を渡しても、マイページへ移る（オープンリダイレクトを防ぐ。CF-6）", async ({ page, baseURL }) => {
  // "/\t/evil.example" は、ブラウザがタブを取り除くと "//evil.example"（別のサイト）になる値。safeNextPath が断る
  for (const next of ["//evil.example/", "/\t/evil.example/"]) {
    // 画面からログインするので、使い回しのログインの印を消してから入る
    await page.context().clearCookies();
    await page.goto(`/aif/login?next=${encodeURIComponent(next)}`);
    await fillLogin(page);
    await expect(page).toHaveURL(/\/mypage$/);
    // このサイト（baseURL）の中にいること（外のサイトへ移っていないこと）
    expect(new URL(page.url()).origin).toBe(new URL(baseURL!).origin);
    await expect(page.getByTestId("mypage")).toBeVisible();
    await page.getByRole("button", { name: "ログアウト" }).click();
    await expect(page.getByRole("banner").getByRole("link", { name: "ログイン", exact: true })).toBeVisible();
  }
});
