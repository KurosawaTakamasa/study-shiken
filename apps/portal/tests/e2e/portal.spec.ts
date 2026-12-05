/*
  入口のサイト（study-shiken.com）の通し確認（MX-5）。
    1. トップが開け、基本情報のカードのボタンが fe.study-shiken.com を指す
    2. AWS AI プラクティショナーのカードも「公開中」で、aif.study-shiken.com を指す（2026-11-29 に公開）
    3. 運営者のページに肩書きが出て、名前は出ない
    4. スマホ幅（375px）で横にはみ出さない
*/
// test・expect は、テストごとに別の送り元の IP を名乗る準備をしたもの（./fixtures.ts。手元の API の回数の制限のため）
import { expect, test } from "./fixtures";

test("トップ：基本情報のカードは fe.study-shiken.com へ、AWS AI のカードは aif.study-shiken.com へ（どちらも公開中）", async ({ page }) => {
  const res = await page.goto("/");
  expect(res?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1, name: "スタディしけん" })).toBeVisible();

  // 公開中の試験は「準備中」の印がなく、ボタンがそのサイトを指す（2026-11-29 から「公開中」の印は出さない）
  for (const id of ["fe", "aif", "joho1", "bio"]) {
    const card = page.getByTestId(`exam-${id}`);
    await expect(card.getByTestId("exam-status")).toHaveCount(0);
    await expect(card.getByRole("link")).toHaveAttribute("href", `https://${id}.study-shiken.com`);
  }
  // 試験は分野ごとにまとまる：基本情報は情報処理技術者試験、AWS AI はクラウド・AI、情報Ⅰ・生物は共通テスト
  await expect(page.getByTestId("category-ipa").getByTestId("exam-fe")).toBeVisible();
  // 情報処理安全確保支援士（科目A-2）は、基本情報の横（2026-12-05）
  await expect(page.getByTestId("category-ipa").getByTestId("exam-sc")).toBeVisible();
  await expect(page.getByTestId("category-cloud-ai").getByTestId("exam-aif")).toBeVisible();
  // AWS 認定は4つ。おすすめの順番（CLF → AIF → SAA）が出て、押すとそのカードへ移る（2026-12-03 の組み直し）。
  // AI Business Strategist（aib）は順番には入れず、カードだけ同じ分野に並ぶ（2026-12-03）
  for (const id of ["clf", "saa", "aib"]) {
    await expect(page.getByTestId("category-cloud-ai").getByTestId(`exam-${id}`)).toBeVisible();
  }
  const path = page.getByTestId("path-cloud-ai");
  await expect(path.getByRole("listitem")).toHaveText([/クラウドプラクティショナー/, /AI プラクティショナー/, /ソリューションアーキテクト アソシエイト/]);
  await path.getByRole("link", { name: /ソリューションアーキテクト アソシエイト/ }).click();
  await expect(page).toHaveURL(/#exam-card-saa$/);
  await expect(page.getByTestId("category-kyotsu").getByTestId("exam-joho1")).toBeVisible();
  await expect(page.getByTestId("category-kyotsu").getByTestId("exam-bio")).toBeVisible();

  // お知らせは新しいものから決まった数だけ出るので、いちばん新しいお知らせ（支援士の公開）の日付で確かめる
  await expect(page.getByTestId("news")).toContainText("2026年12月5日");
  // 非公式の表記
  await expect(page.locator("footer")).toContainText("関係のない非公式の学習サイト");
});

test("運営者のページ：肩書きが出て、構造化データ（AboutPage）がある", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1, name: "運営者について" })).toBeVisible();
  await expect(page.locator("main")).toContainText("専門学校で情報処理技術者試験の授業を担当する教員");
  const types = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((s) => s.map((x) => JSON.parse(x.textContent ?? "{}")["@type"]));
  expect(types).toContain("AboutPage");
});

test("トップの正規の URL と構造化データ（WebSite・Organization）", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://study-shiken.com");
  const types = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((s) => s.map((x) => JSON.parse(x.textContent ?? "{}")["@type"]));
  expect(types).toEqual(expect.arrayContaining(["WebSite", "Organization"]));
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 800 } });
  test("トップと運営者のページが横にはみ出さない", async ({ page }) => {
    for (const path of ["/", "/about"]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });
});

test("利用規約とプライバシーポリシーは入口のサイトにあり、すべてのサイトが対象（2026-11-29 に基本情報のサイトから移した）", async ({ page }) => {
  await page.goto("/legal/terms");
  await expect(page.getByRole("heading", { level: 1, name: "利用規約" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "第3条（料金）" })).toBeVisible();
  await expect(page.getByText(/aif\.study-shiken\.com/).first()).toBeVisible();
  await expect(page.getByText(/改定日：2026年11月29日/)).toBeVisible();
  // 規約の中のプライバシーポリシーへのリンクは、同じ入口のサイトの中
  await page.getByRole("link", { name: "プライバシーポリシー" }).first().click();
  await expect(page).toHaveURL(/\/legal\/privacy$/);
  await expect(page.getByRole("heading", { level: 2, name: "3. 本サービスのサイトの間での取扱い" })).toBeVisible();
  // フッターのリンクも入口の中を指す
  await expect(page.locator("footer").getByRole("link", { name: "利用規約" })).toHaveAttribute("href", "/legal/terms");
});

test("目的から選ぶ：押すと、その分野の見出しへ移る", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("goal-kyotsu").click();
  await expect(page).toHaveURL(/#cat-kyotsu$/);
  await expect(page.getByRole("heading", { level: 2, name: "大学入学共通テスト" })).toBeInViewport();
});

test("SEO（2026-11-29）：トップに分野・試験を比べる・特長・よくある質問と、構造化データ（ItemList・FAQPage）がある", async ({ page }) => {
  await page.goto("/");
  for (const name of ["目的から選ぶ", "情報処理技術者試験（国家試験）", "AWS 認定（クラウド・AI）", "大学入学共通テスト", "試験を比べる", "スタディしけんの特長", "よくある質問"]) {
    await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
  }
  // 解説記事のリンクは、分野の中にたたんである。たたんでいても HTML にあり、開くと見える
  const feArticle = page.locator('a[href="https://fe.study-shiken.com/articles/kamoku-b-overview"]');
  await expect(feArticle).toHaveCount(1);
  await page.getByTestId("articles-ipa").locator("summary").click();
  await expect(feArticle).toBeVisible();
  await expect(page.locator('a[href="https://aif.study-shiken.com/articles/aif-overview"]')).toHaveCount(1);
  // 情報処理安全確保支援士の記事も、情報処理技術者試験の分野の中に並ぶ（2026-12-05）
  await expect(page.locator('a[href="https://sc.study-shiken.com/articles/sc-overview"]')).toHaveCount(1);
  // CLF・SAA の記事も、AWS 認定の分野の中に並ぶ（2026-12-03）
  await expect(page.locator('a[href="https://clf.study-shiken.com/articles/clf-overview"]')).toHaveCount(1);
  await expect(page.locator('a[href="https://saa.study-shiken.com/articles/saa-overview"]')).toHaveCount(1);
  await expect(page.locator('a[href="https://aib.study-shiken.com/articles/aib-overview"]')).toHaveCount(1);
  await expect(page.locator('a[href="https://bio.study-shiken.com/articles/kiso-study-plan"]')).toHaveCount(1);
  // 構造化データ：画面の質問の数と、FAQPage の質問の数が同じ
  const types = await page.locator('script[type="application/ld+json"]').allTextContents();
  const data = types.map((t) => JSON.parse(t));
  expect(data.map((d) => d["@type"])).toEqual(expect.arrayContaining(["WebSite", "ItemList", "FAQPage"]));
  const faq = data.find((d) => d["@type"] === "FAQPage");
  const shown = await page.locator("#home-faq").locator("..").locator("summary h3").count();
  expect(faq.mainEntity).toHaveLength(shown);
});
