/*
  用語を覚える機能と、用語のページの通し確認（2026-11-29）。
    1. カード：めくると意味が出て、「覚えた／まだ」で次へ進み、記録がこの端末（localStorage）に残る（読み込み直しても残る）
    2. 4択クイズ：選択肢が4つ出て、選ぶと正誤と意味が出て、記録が残る
    3. 用語のページ：意味・構造化データ（DefinedTerm・BreadcrumbList・FAQPage）・正規の URL・用語ごとの SNS 画像・練習への案内
    4. 章の用語の一覧：DefinedTermSet・レクチャーの見出しの id
    5. 公開のあと（2026-11-29〜）：用語・記事のページは noindex がなく、sitemap.xml に載る
    6. スマホ幅（375px）で、用語の入口・カード・クイズ・用語のページ・記事が横にはみ出さない
*/
import { expect, test, type Page } from "@playwright/test";

/*
  dev（確かめ用）の Worker に当てているか。dev の組み立ては、どのページも noindex・robots.txt は Disallow にしてある
  （src/app/robots.ts。2026-12-02）ので、「検索に載せるページに noindex がない」の確かめは、dev では飛ばします
  （dev の noindex は tests/e2e/dev-site.spec.ts で確かめる）。
  dev の URL は https://study-shiken-<アプリ>-dev.<workers.dev の名前>。workers.dev の名前は個人の名前を含むので書かず、形で見分けます。
*/
const IS_DEV_SITE = /^https:\/\/study-shiken-[a-z0-9]+-dev\./.test(process.env.E2E_BASE_URL ?? "");

/*
  入口のサイトの URL（フッターのリンクの行き先）。
  dev の Worker（npm run deploy:dev で出したもの）に当てるときは、dev の入口へリンクするので
  （src/lib/brand.ts の PORTAL_ORIGIN）、E2E_PORTAL_ORIGIN にその URL を入れて動かす。入れないときは本番の入口。
*/
const PORTAL = process.env.E2E_PORTAL_ORIGIN ?? "https://study-shiken.com";

/** 画面の幅より中身が広くなっていないか（横にはみ出していないか） */
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

/** この端末の用語の記録（localStorage）を読む */
const stored = (page: Page) => page.evaluate(() => JSON.parse(window.localStorage.getItem("study-shiken-bio-words-v1") ?? "{}") as Record<string, { box: number }>);

test("カード：めくって「覚えた／まだ」で進み、記録がこの端末に残る", async ({ page }) => {
  await page.goto("/bio/words/cards?ch=1");
  await expect(page.getByTestId("study-summary")).toContainText("第1章 生物の特徴");
  await expect(page.getByTestId("study-summary")).toContainText("今日の分は 10語");
  await page.getByRole("button", { name: "カードを始める" }).click();
  await expect(page.getByTestId("study-remaining")).toContainText("残り 10枚");

  // 1枚め：めくると意味が出る → 覚えた
  const first = await page.getByTestId("card-front").textContent();
  await page.getByRole("button", { name: "めくる" }).click();
  await expect(page.getByTestId("card-back")).toBeVisible();
  await page.getByRole("button", { name: "覚えた" }).click();
  await expect(page.getByTestId("study-remaining")).toContainText("残り 9枚");

  // 2枚め：まだ → 同じ回のうちにもう一度出るので、残りの数は減らない
  await page.getByTestId("word-card").click();
  await page.getByRole("button", { name: "まだ" }).click();
  await expect(page.getByTestId("study-remaining")).toContainText("残り 9枚");

  const rec = await stored(page);
  expect(Object.keys(rec)).toHaveLength(2);
  expect(Object.values(rec).map((r) => r.box).sort()).toEqual([0, 1]);
  expect(first).toBeTruthy();

  // 読み込み直しても記録が残り、まとめに出る
  await page.reload();
  await expect(page.getByTestId("study-summary")).toContainText("練習中 2語");
});

test("4択クイズ：4つの選択肢から選ぶと、正誤と意味が出て、記録が残る", async ({ page }) => {
  await page.goto("/bio/words/quiz?ch=3");
  await page.getByLabel("用語 → 意味").check();
  await page.getByRole("button", { name: "クイズを始める" }).click();
  await expect(page.getByTestId("quiz-prompt")).toContainText("この用語の意味は？");
  await expect(page.getByTestId("quiz-choice")).toHaveCount(4);
  await page.getByTestId("quiz-choice").first().click();
  await expect(page.getByTestId("quiz-feedback")).toContainText(/正解|不正解/);
  expect(Object.keys(await stored(page))).toHaveLength(1);
  await page.getByRole("button", { name: "次へ" }).click();
  await expect(page.getByTestId("quiz-choice")).toHaveCount(4);
});

test("用語のページ：意味・構造化データ・正規の URL・SNS 画像・練習への案内", async ({ page, request }) => {
  await page.goto("/bio/words/atp");
  await expect(page.getByRole("heading", { level: 1, name: "ATPとは" })).toBeVisible();
  await expect(page.getByTestId("term-meaning")).not.toBeEmpty();
  await expect(page).toHaveTitle(/ATPとは.*生物基礎/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://study-shiken.com/bio/words/atp");
  const lds = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
  const term = lds.find((d) => d["@type"] === "DefinedTerm");
  expect(term.name).toBe("ATP");
  expect(term.inDefinedTermSet).toBe("https://study-shiken.com/bio/words/chapter/1#terms");
  expect(lds.some((d) => d["@type"] === "BreadcrumbList")).toBe(true);
  expect(lds.some((d) => d["@type"] === "FAQPage")).toBe(true);
  // 用語ごとの SNS 画像（PNG）
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(og).toContain("/words/atp/opengraph-image");
  const img = await request.get(new URL(og!).pathname);
  expect(img.headers()["content-type"]).toContain("image/png");
  // 練習・覚える画面への案内
  await expect(page.getByRole("link", { name: "カードで覚える" })).toHaveAttribute("href", "/bio/words/cards?ch=1");
  await expect(page.getByRole("navigation", { name: "パンくず" })).toContainText("第1章 生物の特徴");
});

test("章の用語の一覧：用語集の構造化データと、レクチャーの見出し", async ({ page }) => {
  await page.goto("/bio/words/chapter/4");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("第4章「免疫」の用語");
  await expect(page.locator("#lec-4-2")).toBeVisible();
  const lds = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
  const set = lds.find((d) => d["@type"] === "DefinedTermSet");
  expect(set.hasDefinedTerm.length).toBeGreaterThan(20);
  expect(set["@id"]).toBe("https://study-shiken.com/bio/words/chapter/4#terms");
});

test("公開のあと（2026-11-29〜）：用語・記事のページは noindex がなく、sitemap.xml に載る", async ({ page, request }) => {
  test.skip(IS_DEV_SITE, "dev の Worker は、どのページも noindex にしてあるため（ファイル内の IS_DEV_SITE の説明）");
  for (const path of ["/words", "/words/atp", "/words/chapter/1", "/articles", "/articles/kyotsu-kiso-overview"]) {
    const res = await page.goto(path === "/" ? "/bio" : `/bio${path}`); // 住所の頭 /bio を付けて開く（2026-12-21）
    // robots のメタタグがないページもあるので、待たずに今ある分だけを読む（なければ空の文字）
    const robots = await page.evaluate(() => document.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "");
    expect(robots, path).not.toMatch(/noindex/);
    expect(res?.headers()["x-robots-tag"] ?? "", path).not.toContain("noindex");
  }
  const sitemap = await (await request.get("/bio/sitemap.xml")).text();
  for (const loc of ["/words/atp", "/words/chapter/1", "/articles/kyotsu-kiso-overview", "/sets/bio-kiso-mock-01"]) expect(sitemap).toContain(loc);
});

test("記事：出典と運営者の肩書き・記事の構造化データ", async ({ page }) => {
  await page.goto("/bio/articles/kyotsu-kiso-overview");
  await expect(page.getByRole("heading", { name: "出典" })).toBeVisible();
  await expect(page.getByText("大学・大学院で生物を専攻した専門学校の教員")).toBeVisible();
  const lds = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
  const article = lds.find((d) => d["@type"] === "Article");
  expect(article.publisher["@id"]).toBe(`${PORTAL}/#organization`);
  // 著者は生物のサイトの中だけの @id（入口の Person と肩書きが食い違わないように。src/lib/seo.ts の AUTHOR）
  expect(article.author["@id"]).toBe("https://study-shiken.com/bio/#author");
  expect(article.author.jobTitle).toBe("大学・大学院で生物を専攻した専門学校の教員");
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("用語の入口・カード・クイズ・用語のページ・記事が横にはみ出さない", async ({ page }) => {
    for (const path of ["/words", "/words/chapter/3", "/words/semi-conservative-replication", "/articles/kiso-ch1-points", "/"]) {
      await page.goto(path === "/" ? "/bio" : `/bio${path}`); // 住所の頭 /bio を付けて開く（2026-12-21）
      expect(await noOverflow(page), path).toBe(true);
    }
    await page.goto("/bio/words/cards");
    await page.getByRole("button", { name: "カードを始める" }).click();
    await page.getByRole("button", { name: "めくる" }).click();
    expect(await noOverflow(page)).toBe(true);
    // ボタンは指で押しやすい高さ（44px 以上）
    const box = await page.getByRole("button", { name: "覚えた" }).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await page.goto("/bio/words/quiz");
    await page.getByRole("button", { name: "クイズを始める" }).click();
    await page.getByTestId("quiz-choice").first().click();
    expect(await noOverflow(page)).toBe(true);
  });
});
