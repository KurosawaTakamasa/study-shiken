/*
  E2E で何度も使う操作（guest.spec.ts・user.spec.ts・mobile.spec.ts で共通）。
*/
import type { Page } from "@playwright/test";

/**
 * 今の問題に、決められた数だけ選択肢を選ぶ（複数選択は「（2つ選択）」の数だけ）。
 *
 * @param page ブラウザのページ
 */
export async function answerCurrent(page: Page) {
  const note = page.getByTestId("multi-note");
  const need = (await note.count()) > 0 ? Number((await note.textContent())?.match(/（(\d)つ選択）/)?.[1] ?? 1) : 1;
  const choices = page.getByTestId("question").getByRole("button", { pressed: false });
  for (let i = 0; i < need; i++) await choices.first().click();
}

/**
 * 解答画面で、全問に答えて提出し、結果の画面が出るまで待つ。
 *
 * @param page ブラウザのページ
 * @param count 問題の数
 */
export async function answerAllAndSubmit(page: Page, count: number) {
  for (let i = 0; i < count; i++) {
    await answerCurrent(page);
    if (i < count - 1) await page.getByRole("button", { name: "次へ" }).click();
  }
  await page.getByRole("button", { name: "提出する", exact: true }).click();
  await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
  await page.getByTestId("result").waitFor();
}
