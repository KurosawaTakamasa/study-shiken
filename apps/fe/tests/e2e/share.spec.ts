/*
  SNS シェア（M12）の通し確認。
    1. ゲスト：練習を解いて結果画面へ → 「結果のカードを作る」→ カードの画像・文面・X のリンクが出る。
       文面を書き直すと、X のリンクの文面も変わる。シェアのページ（/share/<ID>）に、カードと OGP の画像がある
    2. ない ID・形の違う ID：ページは「見つかりません」、画像は 404
    3. スマホ幅（375px）：結果画面のシェアの欄と、シェアのページが横にはみ出さない

  ログインした人のカード（受験ID から作る）は、tests/integration/share-card.test.ts で確かめています。
  どのテストもゲストだけなので、公開された画面（E2E_BASE_URL）にも当てられます。
*/
import { expect, test, type Page } from "@playwright/test";

const SET_ID = "practice-01";

/** ゲストとして練習 第1回を何も答えずに提出し、結果画面が出るまで待つ */
async function finishPracticeAsGuest(page: Page) {
  page.on("dialog", (d) => d.accept()); // 確認ダイアログは自動で「OK」にする
  await page.goto(`/fe/sets/${SET_ID}`);
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page).toHaveURL(/\/exam\//);
  await page.getByRole("button", { name: "解答終了" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "提出する" }).click();
  await expect(page).toHaveURL(/\/result\/guest/);
}

/** 「結果のカードを作る」を押し、カードができるまで待って、シェアのページの URL を返す */
async function createCard(page: Page): Promise<string> {
  await page.getByTestId("share-create").click();
  await expect(page.getByTestId("share-ready")).toBeVisible();
  const href = await page.getByRole("link", { name: "シェアのページを見る" }).getAttribute("href");
  // リンクには住所の頭（/fe）が付いている（2026-12-21）
  expect(href).toMatch(/^\/fe\/share\/[A-Za-z0-9_-]{22}$/);
  return href!;
}

test("ゲスト：結果のカードを作ると、画像・文面・X のリンクが出て、シェアのページに OGP の画像がある", async ({
  page,
  request,
}) => {
  await finishPracticeAsGuest(page);
  const sharePath = await createCard(page);

  // 最初の文面と、X の投稿画面のリンク
  const text = page.getByTestId("share-text");
  await expect(text).toHaveValue("基本情報技術者試験 科目Bの練習で5問中0問正解でした！ #基本情報技術者試験 #科目B");
  const xLink = page.getByTestId("share-x");
  await expect(xLink).toHaveAttribute("target", "_blank");
  const first = new URL((await xLink.getAttribute("href"))!);
  expect(first.origin + first.pathname).toBe("https://x.com/intent/post");
  expect(first.searchParams.get("url")).toMatch(new RegExp(`${sharePath}$`));

  // 文面を書き直すと、リンクの文面も変わる
  await text.fill("練習しました #科目B");
  const edited = new URL((await xLink.getAttribute("href"))!);
  expect(edited.searchParams.get("text")).toBe("練習しました #科目B");

  // 画像を保存のボタンは、画像を読み込んだら押せるようになる
  await expect(page.getByTestId("share-save")).toBeEnabled();

  // シェアのページ：見出し・画像・OGP
  await page.goto(sharePath);
  await expect(page.getByRole("heading", { level: 1, name: "科目Bの練習で5問中0問正解でした" })).toBeVisible();
  await expect(page.getByTestId("share-card-image")).toBeVisible();
  const ogImage = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(ogImage).toMatch(new RegExp(`${sharePath}/image$`));
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

  // 画像は PNG で返る
  const image = await request.get(`${sharePath}/image`);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toBe("image/png");
});

/*
  ページは HTML を少しずつ送る作り（<Suspense>）なので、送り始めたあとで「見つからない」と分かっても、
  状態コードは 200 のままになります（/q の問題ページと同じ）。ページは「見つかりません」の表示と noindex を確かめ、
  画像（Route Handler。少しずつ送らない）は 404 を確かめます。
*/
test("ない ID・形の違う ID：ページは「見つかりません」、画像は 404", async ({ page, request }) => {
  for (const id of ["A".repeat(22), "short"]) {
    await page.goto(`/fe/share/${id}`);
    await expect(page.getByRole("heading", { level: 1, name: "ページが見つかりません" })).toBeVisible();
    await expect(page.getByTestId("share-card-image")).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    expect((await request.get(`/fe/share/${id}/image`)).status()).toBe(404);
  }
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("結果画面のシェアの欄と、シェアのページが横にはみ出さない", async ({ page }) => {
    await finishPracticeAsGuest(page);
    const sharePath = await createCard(page);
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(await overflow()).toBe(false);

    await page.goto(sharePath);
    await expect(page.getByTestId("share-card-image")).toBeVisible();
    expect(await overflow()).toBe(false);
  });
});
