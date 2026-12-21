/*
  ================================================================
  3つの出題モード（M3）の通し確認（手元の API〈cf dev〉が必要）
  ================================================================
    1. 模擬試験・練習の一覧：「すべて無料で解けます」の案内、問題数・時間、前回の得点、開始画面へのリンク。
       以前の「無料」「🔒 有料」の印は出ない
    2. 1問ずつモード（ゲスト）：ログインの案内が出る。ページの下の説明（18 の細かい分野の名前、
       ログインしないで解けるページへのリンク）が、サーバーの HTML にそのまま入っている（2026-11-21 SEO）
    3. 1問ずつモード（ログインした利用者）：分野・難易度で絞り込み、解答すると正誤と解説が出て、次の問題へ進める
       「開始する」を押すまで問題は出ず、「終了する」で、この回の結果（解いた数・正答率・解いた問題の一覧）が出る（2026-11-29）
    4. スマホ幅（375px）で、一覧と1問ずつモード（解く画面と結果の画面）が横にはみ出さない

  2026-11-16 に有料プランをやめたので、ログインした人ならだれでも1問ずつモードを使えます。

  テスト用の利用者は、手元の API（cf dev）の D1 に作ります（tests/e2e/helpers/local-api.ts）。
*/
import { expect, test, type Page } from "@playwright/test";

import { SUB_CATEGORY_LABELS } from "../../shared/types/question";
import { ensureTestUser, login as signInAs, type TestUser } from "./helpers/local-api";

/** ログインした利用者（1問ずつモードを使う人） */
let member: TestUser;

test.beforeAll(async () => {
  member = await ensureTestUser("e2e-modes");
});

/** ログイン画面から、指定した利用者でログインし、戻り先に移動するまで待つ */
async function login(page: Page, user: TestUser, next: string) {
  // 共通のログイン画面（AuthScreen）から入力して、ログインが終わるまで待つ（tests/e2e/helpers/local-api.ts）
  await signInAs(page, user, next);
  await expect(page).toHaveURL(new RegExp(next));
  // スマホ幅では「ログイン中」の文字を出さないので（M9）、ログアウトのボタンでログインを確かめる
  // ログインできたかは、ヘッダーのログイン状態の印（data-auth）で確かめる。スマホ幅（640px 未満）では
  // ログアウトのボタンが「メニュー」の中に隠れていて見えないため（2026-11-29 スマホのデザイン）
  await expect(page.getByRole("banner")).toHaveAttribute("data-auth", "authenticated");
}

/** 横にはみ出していない（横スクロールが出ていない）こと */
async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
}

test("模擬試験と練習の一覧：すべて無料の案内が出て、有料の印はなく、ゲストには第4回（練習は第6回）からログインの印が出る", async ({
  page,
}) => {
  await page.goto("/fe/mock");
  // exact: true … 2026-11-21 に足した見出し「模擬試験と練習の違い」にも当たらないよう、名前が完全に同じ見出しだけを探す
  // 2026-12-01 から、見出しに試験の名前を小さく添えている（src/components/ExamHeading.tsx）
  await expect(page.getByRole("heading", { level: 1, name: "基本情報技術者試験 科目B 模擬試験", exact: true })).toBeVisible();
  await expect(page.getByText("すべて無料で解けます")).toBeVisible();
  await expect(page.locator('[data-set-id="mock-01"]')).toContainText("20問・100分");
  // 以前は有料だった第2回も、ほかと同じ形のカードで、「🔒」「有料」の印は付かない
  await expect(page.locator('[data-set-id="mock-02"]')).toContainText("20問・100分");
  await expect(page.locator("[data-set-id]").filter({ hasText: /🔒|有料/ })).toHaveCount(0);
  // ゲストが解けるのは第1〜3回（shared/guest-access.ts）。第4回からは「ログインが必要（無料）」の印
  await expect(page.getByText("第1〜3回は、ログインしなくても解けます。")).toBeVisible();
  await expect(page.locator('[data-set-id="mock-03"] [data-testid="login-badge"]')).toHaveCount(0);
  await expect(page.locator('[data-set-id="mock-04"] [data-testid="login-badge"]')).toHaveText("🔑 ログインが必要（無料）");

  await page.goto("/fe/practice");
  await expect(page.locator('[data-set-id="practice-05"] [data-testid="login-badge"]')).toHaveCount(0);
  await expect(page.locator('[data-set-id="practice-06"] [data-testid="login-badge"]')).toBeVisible();
  await expect(page.locator("[data-set-id]").filter({ hasText: /🔒|有料/ })).toHaveCount(0);
  await expect(page.locator('[data-set-id="practice-01"]')).toContainText("5問・時間制限なし");
  await expect(page.locator('[data-set-id="practice-01"]')).toContainText("前回：");

  await page.locator('[data-set-id="practice-02"]').click();
  await expect(page.getByRole("heading", { name: "練習 第2回" })).toBeVisible();
  await expect(page.getByLabel("試験時間")).toHaveValue("standard");
  await expect(page.getByRole("option", { name: "標準（制限なし）" })).toBeAttached();
});

test("1問ずつ（ゲスト）：ログインの案内が出る", async ({ page }) => {
  await page.goto("/fe/single");
  await expect(page.getByTestId("single-login")).toBeVisible();
});

test("1問ずつ（ゲスト）：サーバーの HTML に、18 の細かい分野の名前と、ログインしないで解けるページへのリンクがある", async ({
  page,
  request,
}) => {
  /*
    検索エンジンがまず読むのは、JavaScript を動かす前の HTML です。
    page.goto ではなく request.get で HTML の文字をそのまま受け取り、説明がサーバー側で出ていることを確かめます。
  */
  const res = await request.get("/fe/single");
  expect(res.ok()).toBe(true);
  const html = await res.text();
  const labels = Object.values(SUB_CATEGORY_LABELS);
  expect(labels).toHaveLength(18);
  for (const label of labels) {
    expect(html, `分野「${label}」の名前`).toContain(`>${label}</dt>`);
  }
  expect(html).toContain('href="/fe/q"');
  expect(html).toContain('href="/fe/sets/mock-01"');
  expect(html).toContain('href="/fe/sets/practice-01"');

  // 画面でも、ログインの案内（上）と説明の見出し（下）の両方が見える
  await page.goto("/fe/single");
  await expect(page.getByTestId("single-login")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "選べる分野" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "難易度の目安" })).toBeVisible();
  await expect(page.getByRole("link", { name: "模擬試験 第1回（20問・100分）" })).toHaveAttribute("href", "/fe/sets/mock-01");
});

test("1問ずつ（ログインした利用者）：絞り込んで解答すると、正誤と解説が出て、次の問題へ進める", async ({ page }) => {
  await login(page, member, "/single");
  await expect(page.getByTestId("single-overview")).toContainText("全部で");
  // 「開始する」を押すまでは、問題は出ない（条件を選ぶ画面だけ）
  await expect(page.locator("[data-question-id]")).toHaveCount(0);

  /*
    分野「情報セキュリティ」・難易度「基礎」で絞り込む（2026-12-01 からチェックの枠。はじめは全部にチェックが付いている）。
    アルゴリズムの枠は「すべて外す」、難易度は「すべて外す」→「基礎」だけにチェック
  */
  const algorithm = page.locator('[data-check-tiles="sub-algorithm"]');
  const difficulty = page.locator('[data-check-tiles="difficulty"]');
  // 各枠の横に、問題の数が出ている（例：「配列 12問」）
  await expect(algorithm.getByText(/\d+問/).first()).toBeVisible();
  await algorithm.getByRole("button", { name: "すべて外す" }).click();
  await difficulty.getByRole("button", { name: "すべて外す" }).click();
  // 何も選んでいない項目があると開始できず、理由が文で出る
  await expect(page.getByRole("button", { name: "開始する" })).toBeDisabled();
  await expect(page.getByTestId("single-start-reason")).toContainText("難易度");
  await difficulty.getByRole("checkbox", { name: /基礎/ }).check();
  await expect(page.getByTestId("single-start-reason")).toHaveCount(0);
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page.getByTestId("single-overview")).toContainText("条件に合う問題");
  await expect(page.getByTestId("single-meta")).toContainText("情報セキュリティ・");
  await expect(page.getByTestId("single-meta")).toContainText("基礎");

  // 解答する前は、正解・解説（出題のねらい）は出ていない
  await expect(page.getByText("出題のねらい")).toHaveCount(0);
  const firstId = await page.locator("[data-question-id]").getAttribute("data-question-id");

  await page.getByRole("button", { name: "ア", exact: true }).click();
  await page.getByRole("button", { name: "解答する" }).click();
  await expect(page.getByTestId("single-verdict")).toContainText(/正解です|不正解です/);
  await expect(page.getByText("出題のねらい")).toBeVisible();
  // 答えたあとは「分類」「正解」「解説」の見出しで区切られている（2026-12-01）
  const explanation = page.getByTestId("explanation");
  for (const name of ["分類", "正解", "解説"]) {
    await expect(explanation.getByRole("heading", { name, exact: true })).toBeVisible();
  }
  await expect(explanation.locator('[data-expl-section="classification"]')).toContainText("情報セキュリティ");
  await expect(explanation.locator('[data-expl-section="answer"]')).toContainText(/あなたの答え：ア（(正解|不正解)）/);
  await expect(page.getByTestId("single-score")).toContainText("/ 1 問 正解");

  // 次の問題へ
  await page.getByRole("button", { name: "次の問題へ" }).click();
  await expect(page.getByRole("button", { name: "解答する" })).toBeVisible();
  const secondId = await page.locator("[data-question-id]").getAttribute("data-question-id");
  expect(secondId).not.toBe(firstId);

  // 解き直しのタブに切り替えられる
  await page.getByRole("tab", { name: "間違えた問題を解き直す" }).click();
  await page.getByRole("button", { name: "解き直しを始める" }).click();
  await expect(page.getByTestId("single-overview")).toContainText("解き直す問題");
});

test("1問ずつ（ログインした利用者）：解説の「擬似言語を動かす」で実行するリンクから、その問題のプログラムが入った画面が開く（2026-12-13）", async ({
  page,
}) => {
  await login(page, member, "/single");
  // アルゴリズムの問題だけにする（プログラムのある問題が出るように、情報セキュリティの枠をすべて外す）
  await page.locator('[data-check-tiles="sub-security"]').getByRole("button", { name: "すべて外す" }).click();
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page.getByTestId("single-overview")).toContainText("条件に合う問題");

  /*
    アルゴリズムの問題にも、プログラムのない問題（表やグラフを読む問題）がまれにあるので、
    リンクが出る問題に当たるまで、解答して次へ進む（10問まで）。
  */
  const link = page.getByRole("link", { name: /このプログラムを「擬似言語を動かす」で実行する/ });
  let questionId = "";
  for (let i = 0; i < 10; i++) {
    questionId = (await page.locator("[data-question-id]").getAttribute("data-question-id")) ?? "";
    await page.getByRole("button", { name: "ア", exact: true }).click();
    await page.getByRole("button", { name: "解答する" }).click();
    await expect(page.getByTestId("single-verdict")).toBeVisible();
    if ((await link.count()) > 0) break;
    await page.getByRole("button", { name: "次の問題へ" }).click();
    await expect(page.getByRole("button", { name: "解答する" })).toBeVisible();
  }
  await expect(link).toBeVisible();
  // 新しいタブで開く（解説の画面を閉じずに戻れるように）
  await expect(link).toHaveAttribute("target", "_blank");

  // 押すと新しいタブで /playground が開き、その問題のプログラムが入っている
  const [playground] = await Promise.all([page.context().waitForEvent("page"), link.click()]);
  await playground.waitForLoadState();
  await expect(playground).toHaveURL(/\/playground$/);
  const notice = playground.getByTestId("playground-imported");
  await expect(notice).toContainText("問題のプログラムを読み込みました");
  await expect(notice).toContainText(`問題 ${questionId} の`);
  const program = playground.getByLabel("プログラム", { exact: true });
  await expect(program).not.toHaveValue("");

  // 「閉じる」で知らせは消え、読み直しても、もう一度は入れ替わらない（置き場所から消してある）
  await notice.getByRole("button", { name: "閉じる" }).click();
  await expect(notice).toHaveCount(0);
  await playground.reload();
  await expect(playground.getByTestId("playground-imported")).toHaveCount(0);
});

test("1問ずつ（ログインした利用者）：「終了する」で、この回の結果（正答率と解いた問題の一覧）が出る（2026-11-29）", async ({
  page,
}) => {
  await login(page, member, "/single");
  await page.getByRole("button", { name: "開始する" }).click();

  // 2問解く（答えはいつも「ア」。正解かどうかは問題による）
  for (let i = 0; i < 2; i++) {
    await page.getByRole("button", { name: "ア", exact: true }).click();
    await page.getByRole("button", { name: "解答する" }).click();
    await expect(page.getByTestId("single-verdict")).toBeVisible();
    if (i === 0) await page.getByRole("button", { name: "次の問題へ" }).click();
  }
  await page.getByRole("button", { name: "終了する", exact: true }).click();

  const summary = page.getByTestId("single-summary");
  await expect(summary.getByRole("heading", { name: "この回の結果" })).toBeVisible();
  await expect(page.getByTestId("single-summary-stats")).toContainText("解いた数2 問");
  await expect(page.getByTestId("single-summary-stats")).toContainText(/正答率(0|50|100) %/);
  // 広い画面では表。1行に、番号・分野・細かい分野・難易度・◯×・正解の記号が並ぶ
  const rows = page.getByTestId("single-summary-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("1");
  await expect(rows.first()).toContainText(/◯ 正解|× 不正解/);
  await expect(rows.first().locator("td").nth(4)).toHaveText(/^[アイウエオカキクケコ]$/);
  // 解き終えた問題は、もう解答の画面には出ていない
  await expect(page.locator("[data-question-id]")).toHaveCount(0);

  // 「同じ条件で続ける」で新しい回が始まり、1問も解かずに終了すると、その旨が出る
  await page.getByRole("button", { name: "同じ条件で続ける" }).click();
  await expect(page.getByTestId("single-score")).toContainText("0 / 0 問 正解");
  await page.getByRole("button", { name: "終了する", exact: true }).click();
  await expect(page.getByTestId("single-summary-empty")).toContainText("1問も解かずに終了しました");

  // 「条件を変える」で、条件を選ぶ画面に戻る
  await page.getByRole("button", { name: "条件を変える" }).click();
  await expect(page.getByRole("button", { name: "開始する" })).toBeVisible();
  await expect(page.getByTestId("single-overview")).toContainText("全部で");
  await expect(page.getByRole("link", { name: "マイページへ" })).toHaveCount(0);
});

test("1問ずつ（ログインした利用者）：出し方（ランダム・未解答だけ・前回間違えただけ）を選べる（2026-11-29）", async ({ page }) => {
  await login(page, member, "/single");
  await expect(page.getByTestId("single-overview")).toContainText("全部で");
  // 出し方は、文字が全部見えるよう、ラジオボタンで並べている
  const order = page.getByRole("group", { name: "出し方" });
  // 出し方は4つ。その下に「未解答の問題の順番」（順番どおり・ランダム）が入れ子で付く（2026-12-13 に今の画面に合わせた）
  const nested = order.getByRole("group", { name: "未解答の問題の順番" });
  await expect(order.getByRole("radio")).toHaveCount(6);
  await expect(nested.getByRole("radio")).toHaveCount(2);
  // 「ランダム」は入れ子の側にもあるので、出し方の側（先に並ぶほう）を指す
  const top = (label: string) => order.getByRole("radio", { name: label, exact: true }).first();
  for (const label of ["おすすめ順（未解答 → 間違えた → 正解した）", "ランダム", "未解答の問題だけ", "前回間違えた問題だけ"]) {
    await expect(top(label)).toBeVisible();
  }
  await expect(top("おすすめ順（未解答 → 間違えた → 正解した）")).toBeChecked();
  for (const label of ["ランダム", "未解答の問題だけ"]) {
    await top(label).check();
    await page.getByRole("button", { name: "開始する" }).click();
    await expect(page.getByTestId("single-overview")).toContainText("条件に合う問題");
    await expect(page.getByRole("button", { name: "解答する" })).toBeVisible();
    // 解き始めると条件のフォームは隠れるので、「終了する」→「条件を変える」で選び直す
    await page.getByRole("button", { name: "終了する", exact: true }).click();
    await page.getByRole("button", { name: "条件を変える" }).click();
    await expect(page.getByTestId("single-overview")).toContainText("全部で");
    // 前に選んだ出し方は、そのまま残っている
    await expect(top(label)).toBeChecked();
  }
});

/*
  トップの「あなたの欄」（2026-12-06。src/components/home/HomeWelcome.tsx）。
  ログインしていなければ登録・ログイン・先に問題を解いてみるの3つのボタン、ログインしていればあいさつと次にやること。
*/
test("トップ：ゲストには登録・ログイン・先に問題を解いてみるの案内、ログインした人にはあいさつと次にやることが出る", async ({ page }) => {
  await page.goto("/fe");
  const guest = page.getByTestId("home-guest");
  await expect(guest).toBeVisible();
  await expect(page.getByTestId("home-member")).toHaveCount(0);
  await expect(guest.getByRole("link", { name: "無料で登録" })).toHaveAttribute("href", "/fe/login?tab=signup");
  await expect(guest.getByRole("link", { name: "ログイン", exact: true })).toHaveAttribute("href", "/fe/login");
  await expect(guest.getByRole("link", { name: /先に問題を解いてみる/ })).toHaveAttribute("href", "/fe/sets/mock-01");
  // 「無料で登録」からは、はじめから新規登録のタブが出る
  await guest.getByRole("link", { name: "無料で登録" }).click();
  await expect(page).toHaveURL(/\/login\?tab=signup/);
  await expect(page.getByLabel("パスワード（確認）")).toBeVisible(); // 新規登録のタブにだけある欄

  await login(page, member, "/");
  const panel = page.getByTestId("home-member");
  await expect(panel).toBeVisible();
  // 記録のある人（ログインしている人）には、欄がヒーローより上に出て、ヒーローは題名と短い一文だけになる（packages/ui/src/mobile.css の 7章）
  await expect(page.locator("html")).toHaveClass(/home-member/);
  await expect(page.locator(".hero-panel .hero-member-only")).toBeVisible();
  await expect(page.locator(".hero-panel .hero-guest-only").first()).toBeHidden();
  expect((await panel.boundingBox())!.y).toBeLessThan((await page.locator(".hero-panel").boundingBox())!.y);
  await expect(panel.getByRole("heading", { name: "おかえりなさい" })).toBeVisible();
  await expect(panel.getByTestId("home-member-streak")).toContainText("連続学習");
  await expect(panel.getByTestId("home-member-next").getByRole("link", { name: "マイページで記録を見る" })).toBeVisible();
  await expect(page.getByTestId("home-guest")).toHaveCount(0);
});

/*
  解いている途中の回（2026-12-06。API の listInProgressSessions）。ホームの「続きから」は、1つめを大きく・2つめから3つを小さな行で、
  マイページの「解いている途中」には全部を出す。一覧の中身は page.route で差しかえる
  （本人の分だけ・数だけを返すことは、API の単体テスト apps/api/tests/in-progress.test.ts で確かめている）。
*/
test("トップの「続きから」とマイページに、解いている途中の回が出る", async ({ page }) => {
  const item = (setId: string, title: string, answered: number, total: number, at: string, i: number) => ({
    exam: "fe",
    sessionId: `e2e-fe-${i}`,
    setId,
    title,
    mode: setId.startsWith("mock") ? "mock" : "practice",
    answered,
    total,
    lastTouchedAt: at,
    deadline: null,
    href: `/sets/${setId}`,
  });
  await page.route("**/api/v1/listInProgressSessions", (route) =>
    route.fulfill({
      json: [
        item("mock-02", "模擬試験 第2回", 8, 20, "2026-12-05T10:00:00.000Z", 0),
        item("practice-03", "練習 第3回", 2, 5, "2026-12-04T10:00:00.000Z", 1),
        item("practice-04", "練習 第4回", 1, 5, "2026-12-03T10:00:00.000Z", 2),
        item("practice-05", "練習 第5回", 4, 5, "2026-12-02T10:00:00.000Z", 3),
        item("practice-06", "練習 第6回", 3, 5, "2026-12-01T10:00:00.000Z", 4),
      ],
    }),
  );
  await login(page, member, "/");
  const resume = page.getByTestId("home-resume");
  await expect(resume).toContainText("模擬試験 第2回");
  await expect(resume).toContainText("8 / 20 問 解答済み");
  await expect(resume.getByRole("link", { name: "続きから解く" })).toHaveAttribute("href", "/fe/sets/mock-02");
  await expect(page.getByTestId("home-resume-row")).toHaveCount(3);

  await page.goto("/fe/mypage");
  await expect(page.getByTestId("mypage-in-progress-row")).toHaveCount(5);
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 740 } });

  test("一覧と1問ずつモードが、横にはみ出さない", async ({ page }) => {
    await page.goto("/fe/practice");
    await expect(page.locator('[data-set-id="practice-01"]')).toBeVisible();
    await expectNoOverflow(page);

    await login(page, member, "/single");
    await expectNoOverflow(page);
    await page.getByRole("button", { name: "開始する" }).click();
    await expect(page.getByRole("button", { name: "解答する" })).toBeVisible();
    await expectNoOverflow(page);

    // 1問解いて終了すると、結果はスマホ幅では表ではなくカードの並びで出て、横にはみ出さない
    await page.getByRole("button", { name: "ア", exact: true }).click();
    await page.getByRole("button", { name: "解答する" }).click();
    await expect(page.getByTestId("single-verdict")).toBeVisible();
    await page.getByRole("button", { name: "終了する", exact: true }).click();
    await expect(page.getByTestId("single-summary-item")).toHaveCount(1);
    await expect(page.getByTestId("single-summary-row")).toBeHidden();
    await expectNoOverflow(page);
  });
});
