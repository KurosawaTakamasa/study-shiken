/*
  いちばん基本の通し確認：トップページが開けること。
  画面を作り始める M0.5 以降で、問題の表示や解答の流れのテストをここに増やします。
*/
import { expect, test } from "@playwright/test";

test("トップページが開ける", async ({ page }) => {
  // async / await ＝ 時間のかかる処理（ページの読み込みなど）が終わるのを待ってから次へ進む書き方
  const response = await page.goto("/");
  expect(response?.ok()).toBe(true);
  await expect(page.locator("body")).toBeVisible();
});

/*
  2026-11-16 に有料プランをやめたので、「特定商取引法に基づく表記」（お金を受け取るサイトに必要な表示）の
  ページはなくしました。フッターの法務ページは、利用規約とプライバシーポリシーの2つです。
*/
test("フッターから法務ページ（利用規約・プライバシーポリシー）を開ける", async ({ page }) => {
  for (const [label, url] of [
    ["利用規約", "/legal/terms"],
    ["プライバシーポリシー", "/legal/privacy"],
  ]) {
    await page.goto("/");
    await page.getByRole("contentinfo").getByRole("link", { name: label }).click();
    await expect(page).toHaveURL(url);
    await expect(page.getByRole("heading", { level: 1, name: label })).toBeVisible();
    // 公開前に埋めるはずの印（【要記入】）が残っていないこと
    await expect(page.getByText("要記入")).toHaveCount(0);
  }
});

/*
  模擬試験・練習の一覧、セットの開始画面、擬似言語を動かすページ、今日の1問の一覧から、
  個々の解説記事（/articles/<名前>）へ直接リンクしていること（2026-11-21 の SEO の更新：内部リンク）。
  フッターにも「科目Bの解説記事」（一覧 /articles）へのリンクがあるので、フッターではなく
  ページの本文（main）の中を調べます。
  modes.spec.ts ではなくここに書くのは、あちらはテスト用の利用者（sandbox）が要り、これはゲストのままで確かめられるためです。
*/
test("模擬試験・練習・セットの開始画面・擬似言語・今日の1問の一覧の本文に、解説記事へのリンクがある", async ({ page }) => {
  for (const path of ["/mock", "/practice", "/sets/mock-01", "/playground", "/q"]) {
    await page.goto(path);
    // href^="/articles/" ＝ 行き先が「/articles/」で始まるリンク（一覧 /articles ではなく、個々の記事）
    const links = page.getByRole("main").locator('a[href^="/articles/"]');
    await expect(links.first(), path).toBeVisible();
    // 開くと記事が出る（リンク切れでない）ことも、1本目で確かめる
    const href = await links.first().getAttribute("href");
    const response = await page.request.get(href ?? "");
    expect([path, href, response.ok()]).toEqual([path, href, true]);
  }
});
