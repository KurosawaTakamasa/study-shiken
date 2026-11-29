/*
  一時的なスクリーンショット撮り（スマホのデザインの見直し用。作業が済んだら消す）。
  SHOT_DIR に、<幅>/<名前>.png で保存する。
*/
import fs from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { ensureTestUser } from "../../../fe/tests/integration/test-users";

const OUT = process.env.SHOT_DIR ?? "/tmp/shots";
const ONLY_GUEST = process.env.SHOT_GUEST === "1";
const WIDTHS = (process.env.SHOT_WIDTHS ?? "375,390,360,1280").split(",").map(Number);
const HEIGHT: Record<number, number> = { 375: 812, 390: 844, 360: 800, 1280: 800 };

async function prep(page: Page) {
  await page.addStyleTag({ content: "nextjs-portal{display:none!important} *{caret-color:transparent!important}" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
}

async function shot(page: Page, w: number, name: string, opts: { mask?: string[] } = {}) {
  await prep(page);
  const dir = path.join(OUT, String(w));
  fs.mkdirSync(dir, { recursive: true });
  await page.screenshot({
    path: path.join(dir, `${name}.png`),
    fullPage: true,
    animations: "disabled",
    mask: (opts.mask ?? []).map((s) => page.locator(s)),
  });
}

async function answerCurrent(page: Page) {
  const note = page.getByTestId("multi-note");
  const need = (await note.count()) > 0 ? Number((await note.textContent())?.match(/（(\d)つ選択）/)?.[1] ?? 1) : 1;
  const choices = page.getByTestId("question").getByRole("button", { pressed: false });
  for (let i = 0; i < need; i++) await choices.first().click();
}

async function solveAndSubmit(page: Page, n: number) {
  for (let i = 0; i < n; i++) {
    await answerCurrent(page);
    if (i < n - 1) await page.getByRole("button", { name: "次へ" }).click();
  }
  await page.getByRole("button", { name: "提出する", exact: true }).click();
  await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
  await expect(page.getByTestId("result")).toBeVisible();
}

async function openAll(page: Page) {
  const btns = page.getByRole("button", { name: "解説を見る", exact: true });
  while ((await btns.count()) > 0) await btns.first().click();
}

for (const w of WIDTHS) {
  test.describe(`${w}px`, () => {
    test.use({ viewport: { width: w, height: HEIGHT[w] ?? 800 } });

    test(`guest ${w}`, async ({ page }) => {
      test.setTimeout(240_000);
      for (const [name, url] of [
        ["01-home", "/"],
        ["02-mock-list", "/mock"],
        ["03-practice-list", "/practice"],
        ["10-single-guest", "/single"],
        ["20-mypage-guest", "/mypage"],
        ["30-articles", "/articles"],
        ["31-article", "/articles/aif-overview"],
        ["40-login", "/login"],
      ] as const) {
        await page.goto(url);
        if (name === "40-login") await expect(page.getByRole("button", { name: "サインイン" }).first()).toBeVisible();
        if (name === "10-single-guest") await expect(page.getByTestId("single-login")).toBeVisible();
        if (name === "20-mypage-guest") await expect(page.getByTestId("mypage-login")).toBeVisible();
        await shot(page, w, name);
      }
      // 回の開始画面 → 解答画面 → 結果
      await page.goto("/sets/aif-p1-01");
      await expect(page.getByRole("button", { name: "練習を始める" })).toBeEnabled();
      await shot(page, w, "04-set-start");
      await page.getByRole("button", { name: "練習を始める" }).click();
      await expect(page.getByTestId("question")).toBeVisible();
      await shot(page, w, "05-solving");
      await solveAndSubmit(page, 10);
      await shot(page, w, "06-result");
      await openAll(page);
      await shot(page, w, "07-result-all");
      // 模擬試験の解答画面（65問・残り時間）
      await page.goto("/sets/aif-mock-01");
      await page.getByRole("button", { name: "模擬試験を始める" }).click();
      await expect(page.getByTestId("question")).toBeVisible();
      await page.getByTestId("question").getByRole("checkbox").check();
      await answerCurrent(page);
      await shot(page, w, "08-mock-solving", { mask: ['[role="timer"]'] });
      await page.getByRole("button", { name: "提出する", exact: true }).click();
      await shot(page, w, "09-mock-confirm", { mask: ['[role="timer"]'] });
      // メニュー（スマホのヘッダー。直したあとだけある）
      const menu = page.getByRole("button", { name: "メニュー" });
      if ((await menu.count()) > 0 && (await menu.isVisible())) {
        await page.goto("/");
        await menu.click();
        await shot(page, w, "50-menu-open");
      }
    });

    test(`user ${w}`, async ({ page }) => {
      test.skip(ONLY_GUEST);
      test.setTimeout(300_000);
      const user = await ensureTestUser("aif-e2e");
      await page.goto(`/login?next=${encodeURIComponent("/single")}`);
      await page.getByLabel("Eメール").or(page.getByLabel("メールアドレス")).first().fill(user.email);
      await page.getByLabel("パスワード", { exact: true }).fill(user.password);
      await page.getByRole("button", { name: "サインイン" }).first().click();
      await expect(page.getByTestId("single-setup")).toBeVisible();
      await shot(page, w, "60-single-setup");
      await page.getByLabel("出題範囲（分野）").selectOption("2");
      await page.getByRole("button", { name: "開始する" }).click();
      await expect(page.getByTestId("question")).toBeVisible();
      await shot(page, w, "61-single-solving");
      await answerCurrent(page);
      await page.getByRole("button", { name: "解答する" }).click();
      await expect(page.getByTestId("single-result")).toBeVisible();
      await shot(page, w, "62-single-result");
      await page.getByRole("button", { name: "終了する" }).click();
      await expect(page.getByTestId("single-summary")).toBeVisible();
      await shot(page, w, "63-single-summary");
      // 入れ子の図のある回（分野1 第6回）
      await page.goto("/sets/aif-p1-06");
      await page.getByRole("button", { name: /練習を始める|最初から始める/ }).click();
      await expect(page.getByTestId("question")).toBeVisible();
      await solveAndSubmit(page, 10);
      await openAll(page);
      await shot(page, w, "64-result-nest");
      await page.goto("/mypage");
      await expect(page.getByTestId("history")).toBeVisible();
      await shot(page, w, "65-mypage");
    });
  });
}
