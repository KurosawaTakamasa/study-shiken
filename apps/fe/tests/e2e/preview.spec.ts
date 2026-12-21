/*
  問題プレビュー画面（/preview）の通し確認。
  全問が表示されること、空欄・図・解答群などの部品が表示されること、
  解説を開けることを確かめます。

  ■ 公開された画面（E2E_BASE_URL。Cloudflare の dev・本番）に当てるとき
    /preview は開発用の画面で、本番のビルドでは 404 にします（正解・解説がまとめて見えてしまうため。src/app/preview/page.tsx）。
    dev の Worker も本番のビルドなので、このファイルのテストは飛ばします。
    代わりに「404 になること」を tests/e2e/smoke.spec.ts で確かめます。
*/
import fs from "node:fs";
import path from "node:path";

import { expect, test } from "@playwright/test";

// test.skip(条件, 理由) をファイルの一番外に書くと、条件が成り立つとき、このファイルのテストをすべて飛ばす
test.skip(Boolean(process.env.E2E_BASE_URL), "公開された画面（本番のビルド）では /preview が 404 になるため（ファイル先頭の説明）");

// 問題本文のファイルの数（＝表示されるはずの問題の数）
const bodyCount = fs
  .readdirSync(path.join(process.cwd(), "content", "questions", "body"))
  .filter((name) => name.endsWith(".json")).length;

test("全問が表示され、エラーが出ない", async ({ page }) => {
  // ブラウザのコンソールに出たエラーを集めておく（表示の途中で起きたエラーに気づくため）
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/fe/preview");

  await expect(page.locator("article[data-question-id]")).toHaveCount(bodyCount);
  expect(bodyCount).toBeGreaterThanOrEqual(135);

  // 部品が表示されているか（問題番号・空欄の枠・図・解答群）
  await expect(page.getByText("問1").first()).toBeVisible();
  expect(await page.locator("[data-blank]").count()).toBeGreaterThan(100);
  expect(await page.locator("article svg").count()).toBeGreaterThan(0);
  expect(await page.getByText("解答群", { exact: true }).count()).toBe(bodyCount);

  expect(errors).toEqual([]);
});

test("解説を開くと、正解と選択肢ごとの解説が表示される", async ({ page }) => {
  await page.goto("/fe/preview");
  const first = page.locator("article[data-question-id]").first();
  await first.getByText("正解と解説").click();
  await expect(first.getByText("出題のねらい")).toBeVisible();
  await expect(first.getByText("（正解）")).toBeVisible();
});

/*
  トレース表つき解説（M11）。
  トレース表は、解説と同じく採点のあとにだけ見せるものなので、
  正解・解説をそのまま並べる開発用のプレビュー画面で、表示の形を確かめます
  （結果画面・1問ずつモードも同じ ExplanationView を使う）。
*/
test("トレース表がある問題は、解説の中に表で表示される", async ({ page }) => {
  await page.goto("/fe/preview");
  // alg-0001 のトレース表：題「reverse({1, 2, 3, 4, 5}) の交換のようす」、見出し「i」「交換する要素番号」「交換後の data」
  const article = page.locator('article[data-question-id="alg-0001"]');
  await article.getByText("正解と解説").click();
  const trace = article.locator("[data-trace-table]");
  await expect(trace.getByRole("heading", { name: "トレース表" })).toBeVisible();
  await expect(trace.getByText("reverse({1, 2, 3, 4, 5}) の交換のようす")).toBeVisible();
  await expect(trace.getByRole("columnheader", { name: "交換後の data" })).toBeVisible();
  await expect(trace.getByRole("cell", { name: "{5, 4, 3, 2, 1}" })).toBeVisible();
});

test("トレース表がない問題には、トレース表の見出しを出さない", async ({ page }) => {
  await page.goto("/fe/preview");
  const article = page.locator('article[data-question-id="sec-0001"]');
  await article.getByText("正解と解説").click();
  await expect(article.getByText("出題のねらい")).toBeVisible();
  await expect(article.locator("[data-trace-table]")).toHaveCount(0);
});

test("スマホ幅（375px）で、長いトレース表があってもページが横にはみ出さない", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/fe/preview");
  // alg-0124 は列が多く、長いセル（51文字）もある表。表だけが横にスクロールすればよい
  const article = page.locator('article[data-question-id="alg-0124"]');
  await article.getByText("正解と解説").click();
  const trace = article.locator("[data-trace-table]");
  await expect(trace.locator("table")).toBeVisible();
  /*
    ページ全体の scrollWidth ではなく、トレース表の枠だけを確かめます。
    /preview は320問を1ページに並べるので、ほかの問題の部品のはみ出しでも落ちてしまい、
    トレース表のせいかどうかが分からなくなるためです。
    確かめること：(1) 表を入れた枠の右端が画面の中にある (2) 表は枠の中で横にスクロールできる
  */
  const box = await trace.evaluate((el) => {
    const scroller = el.querySelector('[role="group"]') as HTMLElement;
    return {
      right: el.getBoundingClientRect().right,
      viewport: window.innerWidth,
      scrolls: scroller.scrollWidth > scroller.clientWidth,
    };
  });
  expect(box.right).toBeLessThanOrEqual(box.viewport);
  expect(box.scrolls).toBe(true);
});

test("スマホ幅（375px）で、問題文と選択肢ごとの解説の長いパスが折り返され、ページが横にはみ出さない", async ({ page }) => {
  // sec-0048 は、問題文の枠と選択肢カの解説に、空白のない長いパス（"/srv/map/public/" など）がある。
  // 結果画面・1問ずつモードも同じ部品なので、ここで直っていれば、どの画面でもはみ出さない
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/fe/preview");
  const article = page.locator('article[data-question-id="sec-0048"]');
  await article.getByText("正解と解説").click();
  // 同じパスは問題文の表にもあるので、解説が開いたことは見出しで確かめる
  await expect(article.getByRole("heading", { name: "選択肢ごとの解説" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});
