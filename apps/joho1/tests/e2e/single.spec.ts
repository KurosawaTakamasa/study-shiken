/*
  1問ずつのモード（/single）と、記録のページの「1問ずつの記録」の通し確認（2026-11-30 開発者の依頼）。
    1. はじめの画面で「開始する」を押すまで、問題を読み込まない
    2. 解答する前に受け取ったデータに、正解・解説が入っていない（解答のあとに、その1問の分だけ届く）
    3. 3問解く（1問めは正解、あとは各空欄の最初の丸）→ 記録のページに、解いた数・正解の数・「◯問中 ◯問を解いた」・間違えた問題が出る
    4. 「間違えた問題を解き直す」で /single?order=wrong が開き、「間違えた問題だけ」が選ばれた状態になる
    5. スマホ幅（375px）で、1問ずつの画面と記録のページが横にはみ出さない
  記録は、このテストのブラウザの localStorage にだけ残ります（テストごとに新しいブラウザなので、前のテストの記録は残らない）。
*/
import fs from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

const QDIR = path.join(process.cwd(), "content", "questions");
/** 解答群の記号（packages/joho1-core/src/types.ts の CHOICE_LABELS と同じ） */
const CHOICE_LABELS = ["⓪", "①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "ⓐ", "ⓑ"];

/** 出してよい問題（reviewed・published）の数（content/ から数える。問題を足しても、このテストを直さなくてよいように） */
const TOTAL = fs
  .readdirSync(path.join(QDIR, "body"))
  .filter((f) => /^j1-\d{4}\.json$/.test(f))
  .filter((f) => ["reviewed", "published"].includes((JSON.parse(fs.readFileSync(path.join(QDIR, "body", f), "utf8")) as { status: string }).status))
  .length;

/**
 * 今の問題を、key のファイルの正解どおりにマークする。
 *
 * @param page ページ
 * @param id 問題の ID
 */
async function markCorrect(page: Page, id: string) {
  const body = JSON.parse(fs.readFileSync(path.join(QDIR, "body", `${id}.json`), "utf8")) as { blanks: { id: string; type: string }[] };
  const key = JSON.parse(fs.readFileSync(path.join(QDIR, "key", `${id}.json`), "utf8")) as { items: { blanks: string[]; answer: string[] }[] };
  const typeOf = new Map(body.blanks.map((b) => [b.id, b.type]));
  for (const item of key.items) {
    for (const [n, b] of item.blanks.entries()) {
      const v = item.answer[n];
      const label = typeOf.get(b) === "digit" ? v : CHOICE_LABELS[Number(v)];
      await page.getByRole("button", { name: `${b} に ${label} をマーク`, exact: true }).click();
    }
  }
}

/** 今の問題の、すべての空欄の最初の丸（⓪ か 0）をマークする */
async function markAllFirst(page: Page) {
  const rows = page.getByTestId("answer-sheet").locator('[data-testid^="sheet-row-"]');
  const n = await rows.count();
  for (let i = 0; i < n; i++) await rows.nth(i).getByRole("button").first().click();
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

  await page.goto("/single");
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
  expect(loadedText).toContain('"blanks"'); // 問題文の応答を本当に受け取っている
  const before = (await page.content()) + loadedText;
  expect(before).not.toContain('"answer"');
  expect(before).not.toContain('"expl"');
  expect(before).not.toContain('"blankNotes"');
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
  expect(wrong, "2・3問めのどちらかは不正解のはず（最初の丸ばかり）").toBeGreaterThan(0);
  await expect(page.getByTestId("single-counts")).toContainText(`この回で解いた数 3問・正解 ${correct}問`);

  // 終了すると、この回の結果
  await page.getByRole("button", { name: "終了する" }).click();
  await expect(page.getByTestId("single-summary-stats")).toContainText("3問");
  await expect(page.getByTestId("single-log").getByRole("listitem")).toHaveCount(3);

  // 記録のページ
  await page.getByRole("link", { name: "記録を見る" }).click();
  await expect(page).toHaveURL(/\/record$/);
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
  await page.goto("/record");
  await expect(page.getByTestId("single-record-empty").getByRole("link", { name: "1問ずつ解く" })).toHaveAttribute("href", "/single");
  await page.goto("/single?order=unanswered");
  await expect(page.getByRole("radio", { name: /未解答の問題だけ/ })).toBeChecked();
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("1問ずつの画面と記録のページが横にはみ出さない", async ({ page }) => {
    const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    await page.goto("/single");
    expect(await noOverflow()).toBe(true);
    await page.getByRole("button", { name: "開始する" }).click();
    await expect(page.getByTestId("question")).toBeVisible();
    await markAllFirst(page);
    await submit(page);
    expect(await noOverflow()).toBe(true);
    await page.getByRole("button", { name: "終了する" }).click();
    expect(await noOverflow()).toBe(true);
    await page.goto("/record");
    await expect(page.getByTestId("single-record-stats")).toBeVisible();
    expect(await noOverflow()).toBe(true);
  });
});
