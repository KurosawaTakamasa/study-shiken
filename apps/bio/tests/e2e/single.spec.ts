/*
  1問ずつのモード（/single）と、記録のページ（/history）の「1問ずつの記録」の通し確認（2026-11-30 開発者の依頼）。
  情報Ⅰのアプリの同じテスト（apps/joho1/tests/e2e/single.spec.ts）と同じ確かめ方を、生物の問題の形（中問・解答番号）に合わせたものです。
    1. はじめの画面で「開始する」を押すまで、問題を読み込まない
    2. 解答する前に受け取ったデータに、正解・解説が入っていない（解答のあとに、その1問の分だけ届く）
    3. 3問解く（1問めは正解、あとは各解答番号の ①）→ 記録のページに、解いた数・正解の数・「◯問中 ◯問を解いた」・間違えた問題が出る
    4. 「間違えた問題を解き直す」で /single?order=wrong が開き、「間違えた問題だけ」が選ばれた状態になる
    5. スマホ幅（375px）で、1問ずつの画面と記録のページが横にはみ出さない
    6. 出題範囲をチェックの枠でいくつでも選べ、?field=3（前からの形）と ?field=1,3（いくつか）の URL で選んだ状態になる。
       1つも選ばないと開始できず、理由が出る。採点のあとは「分類」「正解」「解説」の見出しで区切られる（2026-12-01）
  記録は、このテストのブラウザの localStorage にだけ残ります（テストごとに新しいブラウザなので、前のテストの記録は残らない）。
*/
import fs from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

const QDIR = path.join(process.cwd(), "content", "questions");

/** 出してよい問題（reviewed・published）の数（content/ から数える。問題を足しても、このテストを直さなくてよいように） */
const TOTAL = fs
  .readdirSync(path.join(QDIR, "body"))
  .filter((f) => /^bio-\d{4}\.json$/.test(f))
  .filter((f) => ["reviewed", "published"].includes((JSON.parse(fs.readFileSync(path.join(QDIR, "body", f), "utf8")) as { status: string }).status))
  .length;

/** 分野ごとの、出してよい問題の数（content/ から数える） */
function countOf(field: number): number {
  return fs
    .readdirSync(path.join(QDIR, "body"))
    .filter((f) => /^bio-\d{4}\.json$/.test(f))
    .map((f) => JSON.parse(fs.readFileSync(path.join(QDIR, "body", f), "utf8")) as { status: string; field: number })
    .filter((b) => ["reviewed", "published"].includes(b.status) && b.field === field).length;
}

/** 今の問題のマークの欄（解答番号1つ分の行。小問の順 → 解答番号の順に並ぶ） */
const markRows = (page: Page) => page.getByTestId("question").getByTestId("mark-row");

/**
 * 今の問題を、key のファイルの正解どおりにマークする。
 *
 * @param page ページ
 * @param id 問題の ID
 */
async function markCorrect(page: Page, id: string) {
  const body = JSON.parse(fs.readFileSync(path.join(QDIR, "body", `${id}.json`), "utf8")) as { parts: { no: number }[] };
  const key = JSON.parse(fs.readFileSync(path.join(QDIR, "key", `${id}.json`), "utf8")) as { parts: { no: number; answer: number[] }[] };
  const picks = body.parts.flatMap((p) => key.parts.find((k) => k.no === p.no)!.answer);
  for (const [i, choice] of picks.entries()) await markRows(page).nth(i).getByRole("button").nth(choice).click();
}

/** 今の問題の、すべての解答番号で最初の選択肢（①）を選ぶ */
async function markAllFirst(page: Page) {
  const n = await markRows(page).count();
  for (let i = 0; i < n; i++) await markRows(page).nth(i).getByRole("button").first().click();
}

/** 「解答する」を押して、正解だったか（◯）を返す */
async function submit(page: Page): Promise<boolean> {
  await page.getByRole("button", { name: "解答する" }).click();
  const result = page.getByTestId("single-result");
  await expect(result).toBeVisible();
  await expect(page.getByTestId("single-explanation")).toBeVisible();
  return (await result.textContent())!.includes("◯ 正解");
}

test("1問ずつ：解答の前に正解は届かず、3問解くと記録のページに数と間違えた問題が出て、解き直しの出し方が選ばれる", async ({ page }) => {
  const posts: string[] = [];
  page.on("response", async (r) => {
    if (r.request().method() === "POST") posts.push(await r.text().catch(() => ""));
  });

  await page.goto("/bio/single");
  // 1. 開いただけでは読み込まない
  await expect(page.getByTestId("single-setup")).toBeVisible();
  await expect(page.getByTestId("single-setup-counts")).toContainText(`この範囲の問題 ${TOTAL}問`);
  expect(posts).toHaveLength(0);
  await expect(page.getByRole("radio", { name: /おすすめ順/ })).toBeChecked();
  // サーバーアクション（POST）の応答を待てるようにしてから押す（応答の中身を、あとで確かめるため）
  const loadResponse = page.waitForResponse((r) => r.request().method() === "POST");
  await page.getByRole("button", { name: "開始する" }).click();

  // 2. 受け取った問題文に、正解・解説が入っていない
  const card = page.getByTestId("question");
  await expect(card).toBeVisible();
  const loadedText = await (await loadResponse).text();
  expect(loadedText).toContain('"parts"'); // 問題文の応答を本当に受け取っている
  const before = (await page.content()) + loadedText;
  expect(before).not.toContain('"answer"');
  expect(before).not.toContain('"expl"');
  expect(before).not.toContain('"choiceNotes"');
  await expect(page.getByTestId("single-explanation")).toHaveCount(0);

  // 3. 1問めは正解どおり、2・3問めは最初の丸でマークして解答する
  const results: boolean[] = [];
  for (let i = 0; i < 3; i++) {
    const id = (await card.getAttribute("data-qid"))!;
    if (i === 0) await markCorrect(page, id);
    else await markAllFirst(page);
    results.push(await submit(page));
    if (i < 2) {
      await page.getByTestId("single-result").getByRole("button", { name: "次の問題へ" }).click();
      await expect(page.getByTestId("single-result")).toHaveCount(0);
    }
  }
  expect(results[0]).toBe(true);
  const correct = results.filter(Boolean).length;
  const wrong = 3 - correct;
  expect(wrong, "2・3問めのどちらかは不正解のはず（① ばかり）").toBeGreaterThan(0);
  await expect(page.getByTestId("single-counts")).toContainText(`この回で解いた数 3問・正解 ${correct}問`);

  // 終了すると、この回の結果
  await page.getByRole("button", { name: "終了する" }).click();
  await expect(page.getByTestId("single-summary-stats")).toContainText("3問");
  await expect(page.getByTestId("single-log").getByRole("listitem")).toHaveCount(3);

  // 記録のページ
  await page.getByRole("link", { name: "記録を見る" }).click();
  await expect(page).toHaveURL(/\/history$/);
  await expect(page.getByTestId("single-record-stats")).toContainText("3問");
  await expect(page.getByTestId("single-record-stats")).toContainText(`${correct}問`);
  await expect(page.getByTestId("single-record-coverage")).toHaveText(`出してよい問題 ${TOTAL}問中 3問を解きました。`);
  await expect(page.getByTestId("single-record-wrong").getByRole("listitem")).toHaveCount(wrong);

  // 4. 間違えた問題を解き直す → 出し方が選ばれた状態
  await page.getByRole("link", { name: "間違えた問題を解き直す" }).click();
  await expect(page).toHaveURL(/\/single\?order=wrong$/);
  await expect(page.getByRole("radio", { name: /間違えた問題だけ/ })).toBeChecked();
  await expect(page.getByTestId("single-setup-counts")).toContainText(`前に間違えた ${wrong}問`);
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page.getByTestId("single-counts")).toContainText(`1 / ${wrong}問め`);
});

test("記録がなければ、記録のページに案内と1問ずつへのリンクが出る", async ({ page }) => {
  await page.goto("/bio/history");
  await expect(page.getByTestId("single-record-empty").getByRole("link", { name: "1問ずつ解く" })).toHaveAttribute("href", "/bio/single");
  await page.goto("/bio/single?order=unanswered");
  await expect(page.getByRole("radio", { name: /未解答の問題だけ/ })).toBeChecked();
});

test("1問ずつ：分野をチェックの枠で選べ、URL の ?field= で選んだ状態になり、1つも選ばないと開始できない", async ({ page }) => {
  const tiles = page.locator('[data-check-tiles="single-fields"]');
  // はじめは、すべての分野が選ばれている
  await page.goto("/bio/single");
  await expect(tiles.getByRole("checkbox")).toHaveCount(6);
  for (const box of await tiles.getByRole("checkbox").all()) await expect(box).toBeChecked();
  // 各分野の横に問題の数が出る
  await expect(tiles.getByText(`${countOf(1)}問`, { exact: true }).first()).toBeVisible();

  // すべて外すと、開始できず、理由が出る
  await tiles.getByRole("button", { name: "すべて外す" }).click();
  await expect(page.getByRole("button", { name: "開始する" })).toBeDisabled();
  await expect(page.getByTestId("single-setup-counts")).toContainText("分野が1つも選ばれていません");
  // 1つ選ぶと、その分野の数になり、開始できる
  await tiles.getByRole("checkbox", { name: /分野1：/ }).check();
  await expect(page.getByTestId("single-setup-counts")).toContainText(`この範囲の問題 ${countOf(1)}問`);
  await expect(page.getByRole("button", { name: "開始する" })).toBeEnabled();

  // 前からの形（1つ）：?field=3 は分野3だけ
  await page.goto("/bio/single?field=3");
  await expect(tiles.getByRole("checkbox", { name: /分野3：/ })).toBeChecked();
  await expect(tiles.getByRole("checkbox", { name: /分野1：/ })).not.toBeChecked();
  await expect(page.getByTestId("single-setup-counts")).toContainText(`この範囲の問題 ${countOf(3)}問`);

  // いくつかの形：?field=1,3 は分野1と3。解いて終了すると、出題範囲の文に2つの分野が出る
  await page.goto("/bio/single?field=1,3");
  await expect(tiles.getByRole("checkbox", { name: /分野1：/ })).toBeChecked();
  await expect(tiles.getByRole("checkbox", { name: /分野3：/ })).toBeChecked();
  await expect(tiles.getByRole("checkbox", { name: /分野2：/ })).not.toBeChecked();
  await expect(page.getByTestId("single-setup-counts")).toContainText(`この範囲の問題 ${countOf(1) + countOf(3)}問`);
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page.getByTestId("single-bar")).toContainText("分野1・3（2つの分野：");
  await expect(page.getByTestId("question")).toBeVisible(); // 問題文が届くのを待ってからマークする
  await markAllFirst(page);
  await submit(page);
  // 採点のあとは「分類」「正解」「解説」の見出しで区切られる
  const expl = page.getByTestId("single-explanation");
  await expect(expl.getByRole("heading", { name: "分類" })).toBeVisible();
  await expect(expl.getByTestId("classify")).toContainText(/分野[13]：/);
  await expect(expl.getByRole("heading", { name: "正解", exact: true }).first()).toBeVisible();
  await expect(expl.getByRole("heading", { name: "解説", exact: true }).first()).toBeVisible();
  await expect(expl.getByTestId("part-explanation").first().getByTestId("explanation")).toBeVisible();
  await page.getByRole("button", { name: "終了する" }).click();
  await expect(page.getByTestId("single-summary")).toContainText("出題範囲：分野1・3（2つの分野：生物の特徴、ヒトの体の調節）");
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("1問ずつの画面と記録のページが横にはみ出さない", async ({ page }) => {
    const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    await page.goto("/bio/single");
    expect(await noOverflow()).toBe(true);
    await page.getByRole("button", { name: "開始する" }).click();
    await expect(page.getByTestId("question")).toBeVisible();
    await markAllFirst(page);
    await submit(page);
    expect(await noOverflow()).toBe(true);
    await page.getByRole("button", { name: "終了する" }).click();
    expect(await noOverflow()).toBe(true);
    await page.goto("/bio/history");
    await expect(page.getByTestId("single-record-stats")).toBeVisible();
    expect(await noOverflow()).toBe(true);
  });
});
