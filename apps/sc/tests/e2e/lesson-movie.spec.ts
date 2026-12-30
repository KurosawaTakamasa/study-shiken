/*
  動画解説の通し確認（docs/spec/26-lesson-movies.md）
  ・採点の前：画面・通信のどこにも動画の住所が出ない（動画には正解が出るため）
  ・採点のあと：動画が出て、本当に読み込め、声を切り替えると別の動画になる
*/
import { expect, test } from "@playwright/test";

import { EXAM } from "./exam";
import { answerAllAndSubmit } from "./helpers";

test("ゲスト：採点の前は動画の住所がなく、採点のあとに2つの声の動画を再生できる", async ({ page }) => {
  // 採点の前に受け取った中身（HTML・JavaScript・通信）を全部ためて、動画の住所が混ざっていないか見る
  const early: string[] = [];
  page.on("response", async (r) => {
    if (!/html|javascript|json|x-component/.test(r.headers()["content-type"] ?? "")) return;
    early.push(await r.text().catch(() => ""));
  });
  await page.goto(`/sc/sets/${EXAM}-p1-01`);
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  expect(early.length).toBeGreaterThan(0);
  expect(early.some((t) => /sc\/[0-9a-f]{32}\.mp4/.test(t))).toBe(false);
  await answerAllAndSubmit(page, 10);

  const video = page.locator("video").first();
  await expect(video).toBeVisible();
  const src = await video.getAttribute("src");
  expect(src).toMatch(/^https:\/\/movie\.study-shiken\.com\/sc\/[0-9a-f]{32}\.mp4$/);
  /** 動画の頭の情報を読み込み、長さ（秒）を返す。読み込めなければ 0 */
  const seconds = () => video.evaluate((v: HTMLVideoElement) => new Promise<number>((ok) => {
    v.onloadedmetadata = () => ok(v.duration);
    v.onerror = () => ok(0);
    v.preload = "metadata";
    v.load();
  }));
  expect(await seconds()).toBeGreaterThan(60);

  await page.getByRole("button", { name: "青山龍星" }).first().click();
  await expect(video).not.toHaveAttribute("src", src!);
  expect(await seconds()).toBeGreaterThan(60);
  await expect(page.getByText("VOICEVOX:青山龍星").first()).toBeVisible();
  await page.screenshot({ path: "test-results/lesson-movie.png" });
});
