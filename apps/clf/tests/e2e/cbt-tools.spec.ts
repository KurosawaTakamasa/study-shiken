/*
  解答画面の本番の CBT の道具（2026-12-14 開発者の依頼。packages/ui/src/cbt/CbtTools.tsx）の通し確認。
    1. 問題文の文字を選んで「マーカー」を押すと、選んだ色のマーカーが引ける。「消す」で消える
    2. 選択肢の文字を選んで「打ち消し線」を押すと、線が引ける。選択肢を押して選ぶこともできる
    3. 何も選ばずに押すと、案内が出る
    4. メモは問題ごとに分かれて残る
    5. 画面の色を選ぶと、問題のカードの地と文字の色が変わり、読み込み直しても覚えている
*/
import { expect, test, type Page } from "@playwright/test";

import { EXAM } from "./exam";

/** ゲストで練習の第1回を始める */
async function start(page: Page) {
  await page.goto(`/clf/sets/${EXAM}-p1-01`);
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
}

/**
 * 文（data-anno-field の付いた要素）の中の、from 文字目から to 文字目を選んだ状態にする（人がなぞって選ぶのと同じ）。
 *
 * @param page 画面
 * @param field フィールドの名前（"q"・"c0"…）
 * @param from 始まり
 * @param to 終わり
 */
async function selectText(page: Page, field: string, from: number, to: number) {
  await page.evaluate(
    ([f, a, b]) => {
      const el = document.querySelector(`[data-anno-field="${f}"]`);
      if (!el) throw new Error("文が見つかりません");
      // 文は、改行の位置の調整などで細かい要素に分かれていることがあるので、文字の数を数えながら位置を探す
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const r = document.createRange();
      let seen = 0;
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const len = n.textContent?.length ?? 0;
        if (seen <= (a as number) && (a as number) <= seen + len) r.setStart(n, (a as number) - seen);
        if (seen <= (b as number) && (b as number) <= seen + len) {
          r.setEnd(n, (b as number) - seen);
          break;
        }
        seen += len;
      }
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(r);
    },
    [field, from, to] as const,
  );
}

test("問題文にマーカーを引いて消せる。選択肢に打ち消し線を引ける", async ({ page }) => {
  await start(page);
  const question = page.getByTestId("question");

  // 何も選ばずに押すと、案内が出る
  await page.getByTestId("cbt-marker").click();
  await expect(page.getByTestId("cbt-toolbar")).toContainText("先に、問題文か選択肢の文字をなぞって選んでください。");

  // 緑を選んで、問題文の先頭の4文字にマーカー
  await page.getByTestId("cbt-color-green").click();
  await expect(page.getByTestId("cbt-color-green")).toHaveAttribute("aria-pressed", "true");
  await selectText(page, "q", 0, 4);
  await page.getByTestId("cbt-marker").click();
  const mark = question.locator('mark[data-marker="green"]');
  await expect(mark).toHaveCount(1);
  expect((await mark.textContent())?.length).toBe(4);

  // 同じところを選んで「消す」
  await selectText(page, "q", 0, 4);
  await page.getByTestId("cbt-erase").click();
  await expect(question.locator("mark")).toHaveCount(0);

  // 選択肢 A の先頭の3文字に打ち消し線。選択肢は選ばれていない
  await selectText(page, "c0", 0, 3);
  await page.getByTestId("cbt-strike").click();
  await expect(question.locator('[data-anno-field="c0"] s')).toHaveCount(1);
  await expect(question.getByRole("button", { pressed: true })).toHaveCount(0);

  // 選択肢の文を押すと、その選択肢を選べる
  await question.locator('[data-anno-field="c1"]').click();
  await expect(question.getByRole("button", { name: /^B：/ })).toHaveAttribute("aria-pressed", "true");
});

test("メモは問題ごとに分かれて残る", async ({ page }) => {
  await start(page);
  await page.getByTestId("cbt-memo-toggle").click();
  await page.getByTestId("cbt-memo").fill("問1のメモ");
  await page.getByRole("button", { name: "次へ" }).click();
  await expect(page.getByTestId("cbt-memo")).toHaveValue("");
  await page.getByRole("button", { name: "前へ" }).click();
  await expect(page.getByTestId("cbt-memo")).toHaveValue("問1のメモ");
  await expect(page.getByTestId("cbt-memo-toggle")).toContainText("メモ（あり）");
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 740 } });

  test("道具の帯が横にはみ出さない", async ({ page }) => {
    await start(page);
    await expect(page.getByTestId("cbt-toolbar")).toBeVisible();
    await page.getByTestId("cbt-toolbar").screenshot({ path: "test-results/cbt-toolbar-375.png" });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test("画面の色を選ぶと、問題のカードの色が変わり、次に解くときも同じ色になる", async ({ page }) => {
  await start(page);
  await page.getByTestId("cbt-color-scheme").selectOption({ label: "黒の地に黄色の文字" });
  const card = page.getByTestId("question");
  await expect(card).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(card.locator('[data-anno-field="q"]')).toHaveCSS("color", "rgb(255, 225, 77)");

  await start(page);
  await expect(page.getByTestId("cbt-color-scheme")).toHaveValue("black-yellow");
  await expect(page.getByTestId("question")).toHaveCSS("background-color", "rgb(0, 0, 0)");

  // 標準に戻す（ほかのテストに残さないため）
  await page.getByTestId("cbt-color-scheme").selectOption("standard");
  await expect(page.getByTestId("question")).toHaveCSS("background-color", "rgb(255, 255, 255)");
});
