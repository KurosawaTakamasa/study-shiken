/*
  ================================================================
  引っぱって更新の通し確認（packages/ui/src/PullToRefresh.tsx。2026-11-30）
  ================================================================
  開発者の依頼「下方向の枠外に画面をスライドすると更新されるように。問題を解いている場合は更新していいか確認する」。
    1. ページのいちばん上で、指を下へ十分に引っぱって離すと、ページが読み込み直される
    2. 引っぱりが足りないとき・横に動かしたときは、読み込み直さない
    3. 解いている途中（ゲストの練習）だと、確認ダイアログが出る。「やめる」で閉じると解答画面のまま残り、
       「更新する」で読み込み直す（ブラウザの beforeunload の確認は重ねて出ない）
    4. スマホの問題一覧の板（画面に重ねて出す部品）が開いているあいだは、反応しない

  ■ 指の操作のまね方
    Playwright には「指で引っぱる」操作がないので、Chrome の開発用の窓口（CDP ＝ Chrome DevTools Protocol）の
    Input.dispatchTouchEvent で、本物の指の合図（touchstart → touchmove → touchend）を送ります。
    hasTouch: true ＝ さわれる画面の端末として開く（これがないと、ページに touch の合図が届かない）。

  ■ 読み込み直したかの見分け方
    読み込む前に window にしるし（__beforeReload）を置き、あとで消えていれば読み込み直した、と判断します
    （読み込み直すと、JavaScript の値はすべて初めからになるため）。
  バックエンド（sandbox）がなくても動く（ゲストの画面だけを使う）。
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
  await page.goto(("/aif"));
  await mark(page);
  const loaded = page.waitForEvent("load");
  await pull(page, 160);
  await loaded;
  expect(await marked(page)).toBe(false);
});

test("引っぱりが足りないとき・横に動かしたときは、読み込み直さない", async ({ page }) => {
  await page.goto(("/aif"));
  await mark(page);
  await pull(page, 40); // 足りない
  await pull(page, 60, 200); // 横の動きのほうが大きい
  await page.waitForTimeout(500);
  expect(await marked(page)).toBe(true);
});

test("解いている途中は確認が出る。やめると残り、更新すると読み込み直す", async ({ page }) => {
  const dialogs: string[] = [];
  page.on("dialog", async (d) => {
    dialogs.push(d.type());
    await d.accept();
  });
  await page.goto("/aif/sets/aif-p1-01");
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  await page.getByTestId("question").getByRole("button").first().click(); // 1問選んでおく
  await expect(page.locator("html")).toHaveAttribute("data-leave-guard", "on");
  await mark(page);

  // 引っぱる → 確認ダイアログ（ゲストの文）。読み込み直していない
  await pull(page, 160);
  const confirm = page.getByRole("dialog", { name: "ページを読み込み直しますか？" });
  await expect(confirm).toBeVisible();
  await expect(confirm).toContainText("ゲストで解いているときは、途中の解答を保存していません");
  // 「やめる」にフォーカスがある（うっかり Enter で消さないように）
  await expect(confirm.getByRole("button", { name: "やめる" })).toBeFocused();
  await confirm.getByRole("button", { name: "やめる" }).click();
  await expect(confirm).toBeHidden();
  await expect(page.getByTestId("question")).toBeVisible();
  expect(await marked(page)).toBe(true);

  // もう一度引っぱって「更新する」→ 読み込み直して、はじめの画面に戻る
  await pull(page, 160);
  await expect(confirm).toBeVisible();
  const loaded = page.waitForEvent("load");
  await confirm.getByRole("button", { name: "更新する" }).click();
  await loaded;
  expect(await marked(page)).toBe(false);
  await expect(page.getByRole("button", { name: "練習を始める" })).toBeVisible();
  // 画面の中で「更新する」を選んだので、ブラウザの確認（beforeunload）は出ない
  expect(dialogs).toEqual([]);
});

test("問題一覧の板が開いているあいだは、引っぱっても反応しない", async ({ page }) => {
  await page.goto("/aif/sets/aif-p1-01");
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  await page.getByRole("button", { name: "一覧", exact: true }).click();
  await expect(page.getByRole("navigation", { name: "問題番号の一覧" })).toBeVisible();
  await mark(page);
  await pull(page, 160);
  await page.waitForTimeout(500);
  await expect(page.getByRole("dialog", { name: "ページを読み込み直しますか？" })).toBeHidden();
  expect(await marked(page)).toBe(true);
});
