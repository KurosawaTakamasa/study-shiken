/*
  ================================================================
  結果の画面の「この分野を記事で復習する」（M-1。docs/spec/19-mini-quiz-backlinks.md）の通し確認
  ================================================================
    練習 第1回（5問）を、ゲストのまま1問も答えずに提出する（全問不正解 ＝ どの細かい分野も 0% で、60%未満になる）。
    1. 「次にやること」の下に「この分野を記事で復習する」が出て、分野の名前・正答率と、解説記事（/articles/...）へのリンクが並ぶ
    2. 出る分野は3つまで。同じ記事は1回だけ
    3. 画面のいちばん下の「次のステップ」に、同じ記事がもう一度出ない（重なったら次のステップの側を外す決まり）

  REVIEW_SHOT_DIR（フォルダの場所）を付けて流すと、PC（1280px）と iPhone 13 の幅で、欄のスクリーンショットを保存します
  （見た目を確かめるときだけ。ふだんのテストでは保存しない）。
*/
import { devices, expect, test, type Page } from "@playwright/test";

const SET_ID = "practice-01";
const SHOT_DIR = process.env.REVIEW_SHOT_DIR;

/**
 * 練習 第1回を、1問も答えずに提出して、結果の画面を開く。
 *
 * @param page ブラウザのページ
 */
async function submitBlank(page: Page) {
  page.on("dialog", (d) => d.accept());
  await page.goto(`/fe/sets/${SET_ID}`);
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page).toHaveURL(/\/exam\//);
  await page.getByRole("button", { name: "解答終了" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "提出する" }).click();
  await expect(page).toHaveURL(/\/result\/guest/);
}

/**
 * 「この分野を記事で復習する」の中身を確かめ、記事の href の並びを返す。
 *
 * @param page ブラウザのページ
 * @returns 記事のリンクの href
 */
async function checkReview(page: Page): Promise<string[]> {
  const review = page.getByTestId("review-articles");
  await expect(review.getByRole("heading", { name: "この分野を記事で復習する" })).toBeVisible();
  const groups = review.getByTestId("review-group");
  const n = await groups.count();
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThanOrEqual(3);
  // どの分野も 0%（1問も答えていない）なので、「正答率60%未満」の札が付く
  await expect(groups.first()).toContainText("0%");
  await expect(groups.first()).toContainText("正答率60%未満");
  const hrefs = await review.getByTestId("review-article-link").evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));
  expect(hrefs.length).toBeGreaterThan(0);
  // リンクには住所の頭（/fe）が付いている（2026-12-21）
  for (const h of hrefs) expect(h).toMatch(/^\/fe\/articles\/[a-z0-9-]+$/);
  expect(new Set(hrefs).size).toBe(hrefs.length); // 同じ記事は1回だけ
  return hrefs;
}

test("ゲストで練習を全問不正解で提出すると、苦手な分野の解説記事へのリンクが出て、次のステップと重ならない", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await submitBlank(page);
  const hrefs = await checkReview(page);

  // 「次にやること」より下にある（得点 → 次にやること → この分野を記事で復習する の順）
  const stepsBox = await page.getByTestId("next-steps").boundingBox();
  const reviewBox = await page.getByTestId("review-articles").boundingBox();
  expect(reviewBox!.y).toBeGreaterThan(stepsBox!.y);

  // 次のステップのカードに、同じ記事が出ていない
  const roadmapHrefs = await page
    .getByTestId("roadmap-next-card")
    .evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));
  for (const h of roadmapHrefs) expect(hrefs).not.toContain(h.replace(/^https:\/\/[^/]+/, ""));

  // 記事のリンクを押すと、その記事が開く
  await page.getByTestId("review-article-link").first().click();
  await expect(page).toHaveURL(new RegExp(`${hrefs[0]}$`));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  if (SHOT_DIR) {
    await page.goBack();
    await page.getByTestId("review-articles").screenshot({ path: `${SHOT_DIR}/fe-pc-1280.png` });
  }
});

test.describe("スマホ（iPhone 13 の幅）", () => {
  // defaultBrowserType（WebKit）は外し、画面の大きさ・タッチなどだけを iPhone 13 にする（Chromium のまま流すため）
  const { defaultBrowserType: _browser, ...iphone13 } = devices["iPhone 13"];
  void _browser;
  test.use(iphone13);

  test("欄が横にはみ出さない", async ({ page }) => {
    await submitBlank(page);
    await checkReview(page);
    const box = await page.getByTestId("review-articles").boundingBox();
    const width = page.viewportSize()!.width;
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    // ページ全体も横にはみ出さない
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (SHOT_DIR) await page.getByTestId("review-articles").screenshot({ path: `${SHOT_DIR}/fe-iphone13.png` });
  });
});
