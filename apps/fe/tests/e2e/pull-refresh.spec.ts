/*
  ================================================================
  引っぱって更新の通し確認（packages/ui/src/PullToRefresh.tsx。2026-11-30）
  ================================================================
  開発者の依頼「下方向の枠外に画面をスライドすると更新されるように。問題を解いている場合は更新していいか確認する」。
    1. ページのいちばん上で、指を下へ十分に引っぱって離すと、ページが読み込み直される
    2. 解答画面（ゲストの練習）だと、確認ダイアログが出る。「やめる」で閉じると解答画面のまま残り、
       「更新する」で読み込み直す。ブラウザの beforeunload の確認は重ねて出ず、解答はこのブラウザに保存しているので続きから戻る
       （ダイアログの文「読み込み直しても続きから解けます」がうそでないことも、ここで確かめる）
  指の操作のまね方・読み込み直したかの見分け方は、apps/aif/tests/e2e/pull-refresh.spec.ts の先頭と同じ
  （Chrome の開発用の窓口 CDP で touch の合図を送る・window に置いたしるしが消えたかを見る）。
  問題本文の読み込みに手元の API（cf dev）が要る（exam.spec.ts と同じ）。
*/
import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

/**
 * 指を (x, y) に置き、下へ distance（px）だけ、少しずつ動かして離す。
 *
 * @param page 操作するページ
 * @param distance 下へ動かす量（px）
 * @param dx 横へ動かす量（px。横向きの動きを確かめるとき）
 * @param start 指を置く位置
 */
async function pull(page: Page, distance: number, dx = 0, start = { x: 195, y: 160 }) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: start.x, y: start.y }] });
  const steps = 10;
  for (let i = 1; i <= steps; i++) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: start.x + (dx * i) / steps, y: start.y + (distance * i) / steps }],
    });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}

/** 読み込み直したかを見分けるしるしを置く（いちばん上までスクロールしておく） */
async function mark(page: Page) {
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    (window as unknown as { __beforeReload?: boolean }).__beforeReload = true;
  });
}

/** しるしが残っているか（残っていれば、読み込み直していない） */
async function marked(page: Page): Promise<boolean> {
  return page.evaluate(() => (window as unknown as { __beforeReload?: boolean }).__beforeReload === true);
}

test("いちばん上で下へ引っぱって離すと、読み込み直す", async ({ page }) => {
  await page.goto("/fe");
  await mark(page);
  const loaded = page.waitForEvent("load");
  await pull(page, 160);
  await loaded;
  expect(await marked(page)).toBe(false);
});

test("解答画面では確認が出る。やめると残り、更新すると読み込み直して続きから解ける", async ({ page }) => {
  const dialogs: string[] = [];
  page.on("dialog", async (d) => {
    dialogs.push(d.type());
    await d.accept();
  });
  await page.goto("/fe/sets/practice-01");
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page).toHaveURL(/\/exam\//);
  const choice = page.getByRole("button", { name: "ア", exact: true });
  await choice.click();
  await expect(choice).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveAttribute("data-leave-guard", "on");
  await mark(page);

  // 引っぱる → 確認ダイアログ。読み込み直していない
  await pull(page, 160);
  const confirm = page.getByRole("dialog", { name: "ページを読み込み直しますか？" });
  await expect(confirm).toBeVisible();
  await expect(confirm).toContainText("読み込み直しても続きから解けます");
  await confirm.getByRole("button", { name: "やめる" }).click();
  await expect(confirm).toBeHidden();
  expect(await marked(page)).toBe(true);

  // もう一度引っぱって「更新する」→ 読み込み直し、選んだ答え（ア）が戻っている
  await pull(page, 160);
  await expect(confirm).toBeVisible();
  const loaded = page.waitForEvent("load");
  await confirm.getByRole("button", { name: "更新する" }).click();
  await loaded;
  expect(await marked(page)).toBe(false);
  await expect(page).toHaveURL(/\/exam\//);
  await expect(page.getByRole("button", { name: "ア", exact: true })).toHaveAttribute("aria-pressed", "true");
  // 画面の中で「更新する」を選んだので、ブラウザの確認（beforeunload）は出ない
  expect(dialogs).toEqual([]);
});
