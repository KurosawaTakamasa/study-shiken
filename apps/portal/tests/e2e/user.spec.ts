/*
  ================================================================
  ログインした人の通し確認（入口のマイページ。2026-11-29 docs/spec/10-multi-exam.md 9-11。CF-6 から手元の API で）
  ================================================================
    1. ログインすると、戻り先（/mypage）へ移り、ヘッダーが「マイページ・ログアウト」になる
    2. /mypage に、今日のまとめ（連続学習日数）と、勉強している試験の行（基本情報）が出る（手元の API の getPortalOverview の本物の結果）
    3. 表示の確かめ：API の結果をサンプルのデータに差しかえて、2つの試験の行の並び（最近解いた順）と、行を開いた中身
       （合格の目安までの距離・AWS AI の注記・苦手な分野・次にやることのリンク・各試験のマイページへのリンク）を確かめる

  2026-12-05 にマイページを組み直した（開発者の依頼「長くて見にくいので、デザインを再構成して」。src/components/mypage/OverviewView.tsx）。
  試験ごとの大きなカードが「1〜2行の行」になり、くわしい数字・次にやること・各試験のマイページへのリンクは、
  行の2行め（details の summary）を押して開いた中に移りました。閉じた details の中は画面に出ていない（ロールで探せない）ので、
  テストでは先に行を開いてから確かめます（openRow）。連続学習日数の「最長 9日」は、タイル（streak-longest）に分かれました。
    3.5 次のステップ（G-4。2026-12-06）：いちばん最近解いた試験（サンプルでは AWS AI）から先の試験のカードが出る
    4. どの試験も勉強していなければ、試験を選ぶ案内が出る（これもサンプルのデータで）
    5. ログアウトすると、ヘッダーが「ログイン」に戻る
    6. 情報Ⅰのサイトから来たとき（?next= がそのサイトの URL）は、ログインのあとそこへ戻る。一覧にないサイトへは戻らない（G-6）

  使うもの（Cloudflare 移行の CF-6 から）：
    - 手元の API（apps/api の cf dev。playwright.config.ts が動かす。動いていればそれを使う）
    - テスト用の利用者「portal-e2e」（packages/ui/src/testing/local-user.ts の ensureLocalUser を ./local-user.ts から呼び、手元の API に作る）
  以前は AWS の sandbox（amplify_outputs.json）と、AWS AI の E2E で解いた利用者を使っていましたが、
  今は 2 の前に、このテストの中で基本情報の問題を1問解いて、記録を作ります（ほかの E2E を先に動かさなくてよい）。
*/
// test・expect は、テストごとに別の送り元の IP を名乗る準備をしたもの（./fixtures.ts。手元の API の回数の制限のため）
import { expect, test, type Page } from "./fixtures";

import type { PortalOverview } from "../../../fe/shared/portal-overview";

import { RATE_LIMIT_WAIT_MS, ensureLocalUser, type LocalTestUser } from "./local-user";

let user: LocalTestUser;
test.beforeAll(async () => {
  // 回数の制限にかかったときに、待ってやり直す分だけ、時間の上限をのばす（./local-user.ts の説明）
  test.setTimeout(60_000 + RATE_LIMIT_WAIT_MS);
  user = await ensureLocalUser("portal-e2e");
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
      // 最近の模擬試験3回の平均と幅（2026-12-06 H-4 の新しい API の形）
      pass: { unit: "点", value: 550, target: 600, basis: "recent-mocks", mockCount: 3, min: 500, max: 600 },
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
 * 画面は /api/v1/getPortalOverview を呼ぶので、その通信だけを横取りして、決まった答え（JSON の値）を返します。
 *
 * @param page 画面
 * @param overview 返すデータ
 */
async function fakeOverview(page: Page, overview: PortalOverview) {
  await page.route("**/api/v1/getPortalOverview", (route) => route.fulfill({ json: overview }));
}

/**
 * 試験の行を開く（2行め＝ details の summary を押す）。
 *
 * @param row 試験の行（exam-card-<id>）
 */
async function openRow(row: ReturnType<Page["getByTestId"]>) {
  await row.locator("summary").click();
  await expect(row.locator("details")).toHaveAttribute("open", "");
}

/** テスト用の利用者でログインして、マイページに移るまで待つ */
async function login(page: Page) {
  await page.goto("/login?next=%2Fmypage");
  await page.getByLabel("メールアドレス").fill(user.email);
  // 「パスワード」のラベルは「パスワード（確認）」などにも含まれるので、exact で探す
  await page.getByLabel("パスワード", { exact: true }).fill(user.password);
  // 「ログイン」はタブとボタンの両方にあるので、ボタン（role="button"）を押す
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
  await expect(page).toHaveURL(/\/mypage$/);
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
}

/**
 * 基本情報の問題を1問解いて、記録を作る（ログインした画面の cookie を使って、このサイトの /api/v1/… を呼ぶ）。
 * 入口のマイページに、基本情報のカードが出るようにするためです。
 *
 * @param page ログインした画面
 */
async function solveOneFeQuestion(page: Page) {
  const res = await page.request.post("/api/v1/getQuestions", { data: {} });
  expect(res.ok(), await res.text()).toBe(true);
  // 返る形は { questions: [{ body: 問題の本文, progress }] … }（正解・解説は入っていない）
  const { questions } = (await res.json()) as { questions: { body: { id: string } }[] };
  expect(questions.length).toBeGreaterThan(0);
  const submitted = await page.request.post("/api/v1/submitSingle", { data: { questionId: questions[0].body.id, chosen: "ア" } });
  expect(submitted.ok(), await submitted.text()).toBe(true);
}

test("ログインすると、マイページに連続学習日数と、勉強している試験（基本情報）の行が出る。ログアウトで戻る", async ({ page }) => {
  await login(page);
  await solveOneFeQuestion(page);
  await page.reload();
  await expect(page.locator("header").getByRole("link", { name: "マイページ" })).toBeVisible();
  await expect(page.getByTestId("streak")).toContainText(/\d+日/);
  const fe = page.getByTestId("exam-card-fe");
  await expect(fe).toBeVisible();
  await expect(fe).toContainText("基本情報技術者試験 科目B");
  await openRow(fe);
  /*
    リンク先は、基本情報のサイトのマイページ。サイトの URL は API の env の FE_ORIGIN で決まり、手元では http://localhost:3000 のはずですが、
    2026-12-02 の時点の cf dev では FE_ORIGIN が空で届き、API が既定の本番の URL（https://fe.study-shiken.com）を使っています
    （apps/api/src/routes/portal.ts の originsOf）。どちらでも「基本情報のサイトの /mypage」であることを確かめます。
  */
  await expect(fe.getByRole("link", { name: /のマイページを見る$/ })).toHaveAttribute(
    "href",
    /^(http:\/\/localhost:3000|https:\/\/fe\.study-shiken\.com)\/mypage$/,
  );

  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("header").getByRole("link", { name: "ログイン", exact: true })).toBeVisible();
});

test("試験の行の並びと中身（サンプルのデータ）：合格の目安までの距離・注記・苦手な分野・次にやること（最大3つ）", async ({ page }) => {
  await fakeOverview(page, SAMPLE);
  await login(page);
  await expect(page.getByTestId("streak-current")).toContainText("4日");
  await expect(page.getByTestId("streak-longest")).toContainText("9日");

  // 最近解いた順：AWS AI（11/29）が、基本情報（11/28）より上
  const rows = page.locator('[data-testid^="exam-card-"]');
  await expect(rows.first()).toHaveAttribute("data-testid", "exam-card-aif");
  // まだ解いていない試験は、下の「ほかの試験も始めてみる」に出る
  await expect(page.getByTestId("not-started").getByRole("link", { name: "情報処理安全確保支援士 科目A-2" })).toBeVisible();

  const fe = page.getByTestId("exam-card-fe");
  await expect(fe).toContainText("基本情報技術者試験 科目B");
  // 「続きを解く」は、次にやることの1つめへ（読み上げでは、何を解くのかまで伝える）
  await expect(fe.getByRole("link", { name: "続きを解く：苦手な「整列（ソート）」を1問ずつ解く" })).toHaveAttribute(
    "href",
    "https://fe.study-shiken.com/single?sub=sort",
  );
  await openRow(fe);
  await expect(fe).toContainText("2026年11月28日");
  // 2026-12-06 H-1・H-4：平均と幅・このサイトの目安、基本情報にも IRT の注記
  await expect(fe.getByTestId("pass")).toContainText("合格ラインまでの目安（このサイトでの目安）");
  await expect(fe.getByTestId("pass")).toContainText("最近の模擬試験3回の平均 550点（500〜600点）／このサイトの目安 600点");
  await expect(fe.getByTestId("pass")).toContainText("本番の点数に換えたものではありません。本番の試験は IRT");
  await expect(fe.getByTestId("pass")).toContainText("あと50点");
  await expect(fe.getByTestId("weak")).toContainText("整列（ソート）（正答率 33%）");
  await expect(fe.getByRole("listitem").filter({ hasText: /解く|解き直す|出さない/ })).toHaveCount(3);
  // 「続きを解く：…」のリンクと区別するため exact で探す
  await expect(fe.getByRole("link", { name: "模擬試験 第3回を解く", exact: true })).toHaveAttribute("href", "https://fe.study-shiken.com/mock/3");
  await expect(fe.getByRole("link", { name: /のマイページを見る$/ })).toHaveAttribute("href", "https://fe.study-shiken.com/mypage");

  const aif = page.getByTestId("exam-card-aif");
  await openRow(aif);
  // AWS AI のサンプルは前の版の API の形（basis などがない）なので、1回分の「参考」として出る
  await expect(aif.getByTestId("pass")).toContainText("参考（1回分）：最近の模擬試験 75%／このサイトの目安 70%");
  await expect(aif.getByTestId("pass")).toContainText("目安を超えています");
  await expect(aif.getByTestId("pass")).toContainText("本番の点数に換えたものではありません。本番の合格点は");
  await expect(aif.getByTestId("pass")).toContainText("換算スコアで");
});

test("次のステップ（G-4。サンプルのデータ）：いちばん最近解いた AWS AI から、SAA などの先の試験のカードが出る", async ({ page }) => {
  await fakeOverview(page, SAMPLE);
  await login(page);
  // PC の幅で動かしているので、PC の形の側（portal-roadmap）を見る（スマホの形の側は portal-roadmap-m）
  const roadmap = page.getByTestId("portal-roadmap");
  await expect(roadmap).toBeVisible();
  await expect(roadmap.getByRole("heading", { name: "次のステップ" })).toBeVisible();
  const cards = roadmap.getByTestId("portal-roadmap-card");
  await expect(cards).toHaveCount(3);
  // AWS AI の次は SAA（一段上の認定）。入口は試験のサイトではないので、リンクは本番の URL のまま
  await expect(cards.first()).toHaveAttribute("href", "https://saa.study-shiken.com");
  await expect(cards.first()).toContainText("ほかの試験");
});

test("どの試験もまだ勉強していなければ、試験を選ぶ案内が出る（サンプルのデータ）", async ({ page }) => {
  await fakeOverview(page, { streak: null, exams: [] });
  await login(page);
  const none = page.getByTestId("no-exams");
  await expect(none).toBeVisible();
  await expect(none.getByRole("link", { name: "基本情報技術者試験 科目B" })).toHaveAttribute("href", "https://fe.study-shiken.com");
  await expect(none.getByRole("link", { name: "AWS 認定 AI プラクティショナー" })).toHaveAttribute("href", "https://aif.study-shiken.com");
  await expect(page.getByTestId("exam-card-fe")).toHaveCount(0);
  // 勉強している試験がないので、次のステップも出ない
  await expect(page.getByTestId("portal-roadmap")).toHaveCount(0);
});

/*
  情報Ⅰ・生物のサイトの「アカウントに保存（任意）」から来たとき（G-6。2026-12-06）：
  ログインのあと、?next= の情報Ⅰのサイトの記録のページ（#account）へ戻る。一覧にないサイトの URL なら、マイページへ。
  情報Ⅰのサイトの開発サーバーは動かさず、そこへの移動を page.route で受け止めて、行き先の URL だけを確かめる。
*/
test("情報Ⅰのサイトから来たときは、ログインのあと、そのサイトの記録のページへ戻る（一覧にないサイトへは戻らない）", async ({ page }) => {
  await page.route("http://localhost:3003/**", (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>joho1</title><p>情報Ⅰの記録のページ（テスト用）</p>" }));
  await page.goto(`/login?next=${encodeURIComponent("http://localhost:3003/record#account")}`);
  await page.getByLabel("メールアドレス").fill(user.email);
  await page.getByLabel("パスワード", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
  await expect(page).toHaveURL("http://localhost:3003/record#account");

  // ログインしたまま、一覧にないサイトを戻り先にして開くと、マイページへ移る（オープンリダイレクトを防ぐ）
  await page.goto(`/login?next=${encodeURIComponent("https://evil.example/record")}`);
  await expect(page).toHaveURL(/localhost:3002\/mypage$/);
});
