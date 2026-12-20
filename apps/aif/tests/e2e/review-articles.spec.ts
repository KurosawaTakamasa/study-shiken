/*
  ================================================================
  結果の画面の「この分野を記事で復習する」（M-1。docs/spec/19-mini-quiz-backlinks.md）の通し確認（AWS AI）
  ================================================================
    分野1の練習 第1回を、ゲストのまま1問も答えずに提出する（全問不正解 ＝ 分野1が 0% で、60%未満になる）。
    1. 「次にやること」の中に「この分野を記事で復習する」が出て、分野の名前・正答率と、解説記事（/articles/...）へのリンクが並ぶ
       （記事は、記事の一覧 src/lib/articles.ts の relatedDomains に分野1を含むもの。回のページ src/app/sets/[setId]/page.tsx が選ぶ）
    2. 画面のいちばん下の「次のステップ」に、同じ記事がもう一度出ない（重なったら次のステップの側を外す決まり）
    3. スマホ（iPhone 13 の幅）でも、横にはみ出さない

  REVIEW_SHOT_DIR（フォルダの場所）を付けて流すと、PC（1280px）と iPhone 13 の幅で、欄のスクリーンショットを保存します
  （見た目を確かめるときだけ。ふだんのテストでは保存しない）。
*/
import { devices, expect, test, type Page } from "@playwright/test";

/** 試験の ID（回の ID・記事の slug の頭） */
const EXAM = "aif";

const SHOT_DIR = process.env.REVIEW_SHOT_DIR;

/**
 * 分野1の練習 第1回を、1問も答えずに提出して、結果の画面を出す。
 *
 * @param page ブラウザのページ
 */
async function submitBlank(page: Page) {
  await page.goto(`/aif/sets/${EXAM}-p1-01`);
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  await page.getByRole("button", { name: "提出する", exact: true }).click();
  await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
  await page.getByTestId("result").waitFor();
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
  const group = review.getByTestId("review-group").first();
  await expect(group).toContainText("分野1：");
  await expect(group).toContainText("0%");
  await expect(group).toContainText("正答率60%未満");
  const hrefs = await review.getByTestId("review-article-link").evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const h of hrefs) expect(h).toMatch(new RegExp(`^/articles/${EXAM}-[a-z0-9-]+$`));
  return hrefs;
}

test("ゲストで練習を全問不正解で提出すると、分野の解説記事へのリンクが出て、次のステップと重ならない", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await submitBlank(page);
  const hrefs = await checkReview(page);
  const roadmapHrefs = await page
    .getByTestId("roadmap-next-card")
    .evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));
  for (const h of roadmapHrefs) expect(hrefs).not.toContain(h.replace(/^https:\/\/[^/]+/, ""));
  if (SHOT_DIR) await page.getByTestId("review-articles").screenshot({ path: `${SHOT_DIR}/${EXAM}-pc-1280.png` });
});

test.describe("スマホ（iPhone 13 の幅）", () => {
  // defaultBrowserType（WebKit）は外し、画面の大きさ・タッチなどだけを iPhone 13 にする（Chromium のまま流すため）
  const { defaultBrowserType: _browser, ...iphone13 } = devices["iPhone 13"];
  void _browser;
  test.use(iphone13);

  test("欄が横にはみ出さない", async ({ page }) => {
    await submitBlank(page);
    await checkReview(page);
    const width = page.viewportSize()!.width;
    const box = await page.getByTestId("review-articles").boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (SHOT_DIR) await page.getByTestId("review-articles").screenshot({ path: `${SHOT_DIR}/${EXAM}-iphone13.png` });
  });
});
