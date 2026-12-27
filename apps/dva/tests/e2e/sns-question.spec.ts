/*
  ================================================================
  X の「今日の1問」の答えのページ（/q/<ID>）と画像の通し確認（2026-12-27。S-2 と同じ。docs/spec/18-sns-multi-exam.md）
  ================================================================
    1. 配信の問題（dva-sns-0001）のページが開き、解く前の HTML には正解・解説が入っていない（CLAUDE.md のルール1）
    2. 選んで「解答する」を押すと、サーバーで採点した正誤・正解・解説が出る
    3. 練習・模擬試験の問題の ID（dva-0001）は、ページも画像も 404（ID を順に試して前もって見られないように）
    4. 画像（/q/<ID>/x-image）は PNG
  手元の開発サーバー（next dev）では、確認前（draft）の配信の問題も出る決まりなので、問題が reviewed になる前でも確かめられます。
  ログインも API も使わないので、手元の API（cf dev）がなくても動きます。本番に向けては流しません（X にも投稿しません）。
*/
import fs from "node:fs";
import path from "node:path";

import { expect, test } from "@playwright/test";

/** 配信の問題の正解・解説（生成ファイル。解く前のページに入っていないことを確かめるために読む） */
const KEYS = JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", "sns", "keys.generated.json"), "utf8")) as { id: string; explanation: string }[];

test("配信の問題：解く前は正解・解説がなく、解答すると採点の結果と解説が出る", async ({ page }) => {
  const res = await page.goto("/dva/q/dva-sns-0001");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("今日の1問 No.1");
  const explanation = KEYS.find((k) => k.id === "dva-sns-0001")?.explanation ?? "";
  expect(explanation.length).toBeGreaterThan(20);
  // この問題の解説は、問題文にもある更新式（if_not_exists…）で始まるので、冒頭ではなく末尾の20字で比べる
  expect(await page.content()).not.toContain(explanation.slice(-20));

  await page.getByTestId("sns-answer").getByRole("button", { name: /^A/ }).click();
  await page.getByTestId("sns-submit").click();
  const result = page.getByTestId("sns-result");
  await expect(result).toContainText(/正解|不正解/);
  await expect(result.getByTestId("answer-sections")).toContainText("解説");
  // ほかの問題への案内（模擬試験・分野別の練習）
  await expect(page.getByTestId("sns-next").getByRole("link", { name: "模擬試験を解く" })).toHaveAttribute("href", "/dva/mock");
});

test("練習・模擬試験の問題の ID は、ページも画像も 404", async ({ page, request }) => {
  const res = await page.goto("/dva/q/dva-0001");
  expect(res?.status()).toBe(404);
  expect((await request.get("/dva/q/dva-0001/x-image")).status()).toBe(404);
  expect((await request.get("/dva/q/dva-sns-9999")).status()).toBe(404);
});

test("投稿の画像は PNG", async ({ request }) => {
  const res = await request.get("/dva/q/dva-sns-0001/x-image");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/png");
});
