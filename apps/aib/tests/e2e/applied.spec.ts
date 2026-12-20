/*
  ================================================================
  応用問題（本番レベルの長文の事例問題）の通し確認 ── AIB だけにある回（2026-12-09。docs/spec/16-aws-aib.md 6章）
  ================================================================
  guest.spec.ts・user.spec.ts は CLF・SAA・AIB で同じ中身にしているので、AIB だけの確かめはこのファイルに分けました。

    1. トップ：出題モードのタブに「応用問題」があり、一覧（/practice#applied）へ進める
    2. 一覧：応用問題は 4つの分野 × 2回 ＝ 8回。各分野の第1回だけに「登録なしで解けます」の印。
       1問ずつのモードで応用問題だけを解く入口（/single?applied=1）がある
    3. 分野1の応用問題 第1回をゲストで解くと、採点されて解説が出る。問題文は長文（400字以上）
       解く前のページ（HTML）には、正解・解説が入っていない（CLAUDE.md のルール1）
    4. 第2回は、ゲストにはログインの案内になる
*/
import { expect, test } from "@playwright/test";

import { EXAM } from "./exam";
import { answerAllAndSubmit } from "./helpers";

/** 応用問題の1回の問題数（packages/cert-core の試験の設定 AIB.applied.total） */
const APPLIED_TOTAL = 5;
/** 応用問題の回の数（4つの分野 × 2回） */
const APPLIED_SETS = 8;

test("トップ：応用問題のタブから、一覧へ進める", async ({ page }) => {
  await page.goto("/aib");
  await page.getByRole("tab", { name: "応用問題" }).click();
  const button = page.getByTestId("home-mode-applied");
  await expect(button).toBeVisible();
  await expect(button).toContainText(`全${APPLIED_SETS}回`);
  await expect(button).toHaveAttribute("href", "/aib/practice#applied");
});

test("一覧：応用問題は8回。各分野の第1回だけが登録なしで解ける", async ({ page }) => {
  await page.goto("/aib/practice");
  const items = page.getByTestId("applied-sets").getByRole("listitem");
  await expect(items).toHaveCount(APPLIED_SETS);
  // 並びは 分野1 第1回 → 分野1 第2回 → 分野2 第1回 …
  await expect(items.nth(0)).toContainText("分野1の応用問題 第1回");
  await expect(items.nth(0)).toContainText("登録なしで解けます");
  await expect(items.nth(1)).toContainText("分野1の応用問題 第2回");
  await expect(items.nth(1)).toContainText("ログインすると解けます");
  // 1問ずつのモードで応用問題だけを解く入口がある（?applied=1 で「応用問題だけ」を選んでおく。2026-12-09）
  await expect(page.getByTestId("applied-single-link")).toHaveAttribute("href", "/aib/single?applied=1");
  // 応用問題の回は、分野別の練習の欄には並ばない
  await expect(page.getByTestId("practice-sets-1")).not.toContainText("応用問題");
});

test("ゲストで分野1の応用問題 第1回を解くと、採点されて解説が出る", async ({ page, request }) => {
  // 解く前のページ（HTML）に、正解・解説の部品が入っていない（解説は採点のあとにだけ届く）
  const html = await (await request.get(`/aib/sets/${EXAM}-a1-01`)).text();
  expect(html).not.toContain('"choiceNotes"');
  expect(html).not.toContain('"explanation"');

  await page.goto(`/aib/sets/${EXAM}-a1-01`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("分野1の応用問題 第1回");
  await page.getByRole("button", { name: "応用問題を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  // 応用問題は長文（形式チェックの下の目安は 400字。packages/cert-content の APPLIED_LENGTH_LIMITS）
  const text = (await page.getByTestId("question").innerText()).length;
  expect(text).toBeGreaterThan(400);
  // 時間の制限がないので、残り時間は出ない
  await expect(page.getByRole("timer")).toHaveCount(0);
  await answerAllAndSubmit(page, APPLIED_TOTAL);
  await expect(page.getByTestId("score-rate")).toHaveText(/^\d+%$/);
  await expect(page.getByTestId("answer-sections")).toHaveCount(APPLIED_TOTAL);
});

test("応用問題の第2回は、ゲストにはログインの案内になる", async ({ page }) => {
  await page.goto(`/aib/sets/${EXAM}-a1-02`);
  await expect(page.getByTestId("login-required")).toBeVisible();
});
