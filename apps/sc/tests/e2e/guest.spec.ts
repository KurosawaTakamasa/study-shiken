/*
  ================================================================
  ゲスト（ログインしない人）の通し確認（AWS 認定 CLF・SAA・AIB と情報処理安全確保支援士で共通の中身。試験の値は exam.ts）
  ================================================================
    1. トップ：見出し・特長・出題モードのタブ・分野の一覧が出る。検索に載せない印（noindex）は、
       公開の前（exam.ts の INDEXABLE が false）なら付き、公開したあとは付かない。dev のサイトは公開したあとも、
       ヘッダー（X-Robots-Tag）と robots.txt で検索に載せない
    2. 一覧：模擬試験は3回、練習は4つの分野。第1回だけに「登録なしで解けます」の印
    3. 分野1の練習 第1回をゲストで解いて提出すると、正答率・分野別・解説が出て、「記録に残りません」と出る
       解く前のページ（HTML）には、正解・解説が入っていない（CLAUDE.md のルール1）
    4. 模擬試験の第1回は時間（残り時間）が出る
    5. ゲストが解けない回（第2回）・1問ずつ・マイページは、ログインの案内になる
    6. 知らない回の URL は 404
*/
import { expect, test } from "@playwright/test";

import { APP_NAME, EXAM, INDEXABLE, LABELS, MOCK_MINUTES, MOCK_SETS, MOCK_TOTAL } from "./exam";

/**
 * dev（確かめ用）のサイトに向けて流しているか。dev の URL は study-shiken-<アプリ>-dev.… の形
 * （E2E_BASE_URL がないときは、手元の開発サーバー）。dev は公開したあとも検索に載せない。
 */
const IS_DEV_SITE = /-dev\./.test(process.env.E2E_BASE_URL ?? "");
import { answerAllAndSubmit } from "./helpers";

test("トップ：見出し・特長・出題モード・分野が出て、検索に載せるかの印が設定どおり", async ({ page }) => {
  const res = await page.goto("/sc");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(APP_NAME);
  await expect(page.getByTestId("home-highlights")).toContainText(`模擬試験 全${MOCK_SETS}回`);
  // 科目A-2 の分野は7つ（packages/cert-core の SC の設定。AIB の4分野から写したまま 4 になっていたのを直した）
  await expect(page.getByTestId("home-domains").getByRole("listitem")).toHaveCount(7);
  if (INDEXABLE) {
    // 公開したあと：ページの中の印はない（dev でも同じ。dev はヘッダーで止める）
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  } else {
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
  if (!INDEXABLE || IS_DEV_SITE) {
    expect(res?.headers()["x-robots-tag"]).toContain("noindex");
  } else {
    expect(res?.headers()["x-robots-tag"] ?? "").not.toContain("noindex");
  }
  // タブで「分野別の練習」に切り替えられる
  await page.getByRole("tab", { name: "分野別の練習" }).click();
  await expect(page.getByTestId("home-mode-practice")).toBeVisible();
});

test("一覧：模擬試験は2回、練習は4つの分野。第1回だけが登録なしで解ける", async ({ page }) => {
  await page.goto("/sc/mock");
  const mocks = page.getByTestId("mock-sets").getByRole("listitem");
  await expect(mocks).toHaveCount(MOCK_SETS);
  await expect(mocks.nth(0)).toContainText("登録なしで解けます");
  await expect(mocks.nth(1)).toContainText("ログインすると解けます");
  await expect(mocks.nth(0)).toContainText(`${MOCK_TOTAL}問・${MOCK_MINUTES}分`);
  await page.goto("/sc/practice");
  for (const d of [1, 2, 3, 4]) {
    const items = page.getByTestId(`practice-sets-${d}`).getByRole("listitem");
    await expect(items.first()).toContainText("登録なしで解けます");
  }
});

test("ゲストで分野1の練習 第1回を解くと、採点されて解説が出る（記録には残らない）", async ({ page, request }) => {
  // 解く前のページ（HTML）に、正解・解説の部品が入っていない（解説は採点のあとにだけ届く）
  const html = await (await request.get(`/sc/sets/${EXAM}-p1-01`)).text();
  expect(html).not.toContain('"choiceNotes"');
  expect(html).not.toContain('"explanation"');

  await page.goto(`/sc/sets/${EXAM}-p1-01`);
  await expect(page.getByTestId("record-note")).toContainText("記録に残りません");
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  // 選択肢の記号は ア〜エ（SC の試験の設定の labels）
  for (const label of LABELS) await expect(page.getByTestId("question").getByText(label, { exact: true }).first()).toBeVisible();
  // 練習は時間の制限がないので、残り時間は出ない
  await expect(page.getByRole("timer")).toHaveCount(0);
  await answerAllAndSubmit(page, 10);
  await expect(page.getByTestId("score-rate")).toHaveText(/^\d+%$/);
  await expect(page.getByTestId("save-note")).toContainText("記録に残りません");
  await expect(page.getByText("このサイトの目安").first()).toBeVisible();
  // 解説の欄（分類・正解・解説）が、問題の数だけある
  await expect(page.getByTestId("answer-sections")).toHaveCount(10);
});

test("模擬試験の第1回は、残り時間が出る", async ({ page }) => {
  await page.goto(`/sc/sets/${EXAM}-mock-01`);
  await page.getByRole("button", { name: "模擬試験を始める" }).click();
  await expect(page.getByRole("timer")).toContainText(`残り ${MOCK_MINUTES - 1}:`);
  await expect(page.getByText(`問1 / ${MOCK_TOTAL}`)).toBeVisible();
});

test("ゲストが解けない回・1問ずつ・マイページは、ログインの案内になる", async ({ page }) => {
  await page.goto(`/sc/sets/${EXAM}-mock-02`);
  await expect(page.getByTestId("login-required")).toBeVisible();
  await page.goto("/sc/single");
  await expect(page.getByTestId("single-login")).toBeVisible();
  await page.goto("/sc/mypage");
  await expect(page.getByTestId("mypage-login")).toBeVisible();
});

test("知らない回の URL は 404", async ({ page }) => {
  const res = await page.goto(`/sc/sets/${EXAM}-mock-99`);
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ページが見つかりません");
});

test("robots.txt・sitemap.xml・manifest が出る", async ({ request }) => {
  const robots = await (await request.get("/sc/robots.txt")).text();
  if (IS_DEV_SITE) {
    // dev は、ロボットに読ませない
    expect(robots).toContain("Disallow: /");
  } else if (INDEXABLE) {
    // 公開したあとは、sitemap の場所を知らせる
    expect(robots).toContain(`Sitemap: https://study-shiken.com/sc/sitemap.xml`);
  } else {
    // 公開の前なので、sitemap は知らせない
    expect(robots).not.toContain("Sitemap");
  }
  const sitemap = await (await request.get("/sc/sitemap.xml")).text();
  // 回の開始画面は検索に出さない（noindex, follow）ので、sitemap には載せない（2026-12-13 の SEO の直し）。一覧は載せる
  expect(sitemap).toContain("/mock");
  expect(sitemap).not.toContain("/sets/");
  const manifest = await (await request.get("/sc/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
});
