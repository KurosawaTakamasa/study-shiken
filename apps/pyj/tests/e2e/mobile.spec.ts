/*
  ================================================================
  スマホの通し確認（375px。Python 3 実践試験。AIB・G検定の tests/e2e/mobile.spec.ts と同じ中身に、コードの確かめを足した）
  ================================================================
    1. ヘッダーは1段で、リンクは「メニュー」ボタンの中。開け閉めでき、Esc で閉じるとフォーカスがボタンに戻る
    2. 解答画面：問題番号の一覧は「一覧」ボタンで開く板に出て、番号を押すとその問題へ移って閉じる
    3. どのページも、横にはみ出さない（ページ全体が横にずれない）
    4. PC の幅（1280px）では、メニューボタンは出ず、ヘッダーにリンクが並ぶ
    5. （PY-4）問題文のコード（q.code）は「PYTHON のコード」の枠に等幅で出て、長い行は枠の中で横にスクロールする
       （ページははみ出さない）。選択肢がコードの問題（codeChoices）は、選択肢が等幅・折り返さず・枠の中で横スクロール。
       結果の画面（コードの選択肢・解説の中のコード）も、ページははみ出さない
  ゲストの画面だけを使うので、ログインは要らない。
*/
import { expect, test, type Locator, type Page } from "@playwright/test";

import { EXAM, MOCK_TOTAL } from "./exam";
import { answerAllAndSubmit } from "./helpers";

/**
 * 模擬試験の第1回で、長いコードのある問題（npm run sets:build の結果。2026-12-15）。
 * 問29（pyj-0109）は問題文のコードの行が65字、問32（pyj-0125）は選択肢のコードの行が64字ある。
 * 回を組み直して問題が入れ替わったら、ここの番号を直す。
 */
const LONG_CODE_Q = 29;
const LONG_CHOICE_Q = 32;

/**
 * 解答画面で、問題番号の一覧から n 番めの問題へ移る（スマホの幅では「一覧」ボタンの板から）。
 *
 * @param page ブラウザのページ
 * @param n 問題の番号
 */
async function goToQuestion(page: Page, n: number) {
  await page.getByRole("button", { name: "一覧" }).click();
  await page.getByRole("navigation", { name: "問題番号の一覧" }).getByRole("button", { name: new RegExp(`^問${n}（`) }).click();
  await expect(page.getByText(`問${n} / ${MOCK_TOTAL}`)).toBeVisible();
}

/**
 * 要素が「等幅の字・折り返さない・中身が枠より広く、枠の中で横にスクロールできる」か。
 *
 * @param el 調べる要素
 */
async function expectScrollableCode(el: Locator) {
  const s = await el.evaluate((e) => {
    const cs = getComputedStyle(e);
    return { font: cs.fontFamily, ws: cs.whiteSpace, ox: cs.overflowX, scroll: e.scrollWidth, client: e.clientWidth };
  });
  expect(s.font).toMatch(/mono/i);
  expect(s.ws).toBe("pre");
  expect(s.ox).toBe("auto");
  expect(s.scroll).toBeGreaterThan(s.client);
}

/**
 * ページが横にはみ出していないか（文書の幅が、画面の幅より広くないか）。
 *
 * @param page ブラウザのページ
 */
async function expectNoHorizontalScroll(page: Page) {
  const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(scroll).toBeLessThanOrEqual(client);
}

test.describe("スマホの幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("ヘッダーのメニューは開け閉めでき、Esc で閉じるとフォーカスがボタンに戻る", async ({ page }) => {
    await page.goto("/python-jissen");
    const button = page.getByRole("button", { name: "メニュー" });
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("navigation", { name: "出題モード" })).toBeHidden();
    await button.click();
    const menu = page.getByRole("navigation", { name: "メニュー" });
    for (const name of ["模擬試験", "分野別の練習", "1問ずつ"]) await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();
    await button.click();
    await menu.getByRole("link", { name: "分野別の練習", exact: true }).click();
    await expect(page).toHaveURL(/\/practice$/);
  });

  test("解答画面：一覧ボタンで問題番号の板を開き、番号を押すとその問題へ移って閉じる", async ({ page }) => {
    await page.goto(`/python-jissen/sets/${EXAM}-mock-01`);
    await page.getByRole("button", { name: "模擬試験を始める" }).click();
    await expect(page.getByTestId("question")).toBeVisible();
    const grid = page.getByRole("navigation", { name: "問題番号の一覧" });
    await expect(grid).toBeHidden();
    await page.getByRole("button", { name: "一覧" }).click();
    await expect(grid).toBeVisible();
    await grid.getByRole("button", { name: /^問5（/ }).click();
    await expect(grid).toBeHidden();
    await expect(page.getByText(`問5 / ${MOCK_TOTAL}`)).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("問題文のコードは PYTHON のコードの枠に出て、長い行でもページははみ出さない", async ({ page }) => {
    await page.goto(`/python-jissen/sets/${EXAM}-mock-01`);
    await page.getByRole("button", { name: "模擬試験を始める" }).click();
    await goToQuestion(page, LONG_CODE_Q);
    const block = page.getByTestId("question").getByTestId("code-block");
    await expect(block).toBeVisible();
    // 読み上げの名前は、言語の名前（lang: "python"）から作る
    const pre = block.getByLabel("PYTHON のコード");
    await expect(pre).toBeVisible();
    await expectScrollableCode(pre);
    await expectNoHorizontalScroll(page);
  });

  test("選択肢がコードの問題は、選択肢が等幅・折り返さず、枠の中で横にスクロールする", async ({ page }) => {
    await page.goto(`/python-jissen/sets/${EXAM}-mock-01`);
    await page.getByRole("button", { name: "模擬試験を始める" }).click();
    await goToQuestion(page, LONG_CHOICE_Q);
    const codes = page.getByTestId("question").locator("[data-code-choice]");
    await expect(codes).toHaveCount(4);
    // いちばん長い選択肢（64字）は、375px の幅では枠に収まらないので、枠の中で横にスクロールする
    const widths = await codes.evaluateAll((els) => els.map((e) => e.scrollWidth - e.clientWidth));
    const longest = codes.nth(widths.indexOf(Math.max(...widths)));
    await expectScrollableCode(longest);
    await expectNoHorizontalScroll(page);
    // 選択肢がコードでない問題（問35）には、コードの印が付かない
    await goToQuestion(page, 35);
    await expect(page.getByTestId("question").locator("[data-code-choice]")).toHaveCount(0);
  });

  test("結果の画面（コードの選択肢・解説の中のコードがある）も、横にはみ出さない", async ({ page }) => {
    await page.goto(`/python-jissen/sets/${EXAM}-p1-01`);
    await page.getByRole("button", { name: "練習を始める" }).click();
    await answerAllAndSubmit(page, 10);
    await expect(page.getByTestId("result").locator("[data-code-choice]").first()).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("おもなページが横にはみ出さない", async ({ page }) => {
    for (const path of ["/", "/mock", "/practice", `/sets/${EXAM}-p1-01`, "/articles", "/login", "/single", "/mypage"]) {
      await page.goto(path === "/" ? "/python-jissen" : `/python-jissen${path}`);
      await expectNoHorizontalScroll(page);
    }
  });
});

test.describe("PC の幅（1280px）", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("メニューボタンは出ず、ヘッダーにリンクが並ぶ", async ({ page }) => {
    await page.goto("/python-jissen");
    await expect(page.getByRole("button", { name: "メニュー" })).toBeHidden();
    const nav = page.getByRole("navigation", { name: "出題モード" });
    for (const name of ["模擬試験", "分野別の練習", "1問ずつ"]) await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
  });
});
