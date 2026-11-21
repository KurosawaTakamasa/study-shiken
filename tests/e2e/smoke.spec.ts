/*
  いちばん基本の通し確認：トップページが開けること。
  画面を作り始める M0.5 以降で、問題の表示や解答の流れのテストをここに増やします。
*/
import { expect, test } from "@playwright/test";

import setsJson from "../../content/sets/sets.json";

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

/*
  セットの開始画面は検索に出さず、模擬試験・練習の一覧を検索に出す（2026-11-21 の SEO の更新。開発者の決定）。
    - /sets/<セットID> には noindex, follow（中のリンクはたどってよい）が付き、sitemap.xml に載らない
    - /mock・/practice には noindex がなく、sitemap.xml に載る
    - /mock・/practice には、各回のカードにその回の内訳（分野と難易度ごとの問題数）と、「選び方」の説明がある
  セットの数は sets.json から数えるので、回が増えてもこのテストは直さずに済みます。
  modes.spec.ts ではなくここに書くのは、ゲストのままで確かめられるためです（あちらはテスト用の利用者が要る）。
*/
test("セットの開始画面は noindex で sitemap.xml になく、模擬試験・練習の一覧は検索に出す（SEO）", async ({ request }) => {
  const robotsMeta = async (path: string) => {
    const html = await (await request.get(path)).text();
    return html.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? null;
  };
  expect(await robotsMeta("/sets/mock-01")).toBe("noindex, follow");
  expect(await robotsMeta("/sets/practice-01")).toBe("noindex, follow");
  expect(await robotsMeta("/mock")).toBeNull();
  expect(await robotsMeta("/practice")).toBeNull();

  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).not.toContain("/sets/");
  expect(xml).toMatch(/\/mock<\/loc>/);
  expect(xml).toMatch(/\/practice<\/loc>/);
});

test("模擬試験・練習の一覧に、各回の内訳と選び方の説明がある", async ({ page }) => {
  for (const mode of ["mock", "practice"] as const) {
    const count = setsJson.sets.filter((s) => s.mode === mode).length;
    await page.goto(`/${mode}`);
    // どの回のカードにも、内訳の文（「難易度は基礎◯問・…」）がある
    const features = page.getByTestId("set-feature");
    await expect(features).toHaveCount(count);
    await expect(features.first()).toContainText(/分野は.+問/);
    await expect(features.first()).toContainText(/難易度は.*\d+問/);
    // 一覧の下に「選び方」（どの回から・違い・時間）がある
    const guide = page.getByRole("region", { name: "選び方" });
    await expect(guide).toContainText("どの回から始めるとよいか");
    await expect(guide).toContainText("模擬試験と練習の違い");
    await expect(guide).toContainText(`全${count}回`);
  }
});
