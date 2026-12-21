/*
  画面のスクリーンショットを撮る（目で見て確かめるため）。ふだんの E2E では動かさず、SHOTS_DIR を指定したときだけ動く。
  例：SHOTS_DIR=/tmp/bio-shots npx playwright test shots
  撮るもの：トップ・解答画面（グラフ・図・会話文）・結果と、用語（入口・章・用語・カード・クイズ）・記事を、1280px と 375px の幅で。
  2026-12-01：トップのタブ（章別の練習・1問ずつのパネル）と、1問ずつ（はじめの画面・分野を選んだところ・採点のあと）も撮る。
*/
import { expect, test } from "@playwright/test";

const DIR = process.env.SHOTS_DIR;

for (const [name, width] of [
  ["1280", 1280],
  ["375", 375],
] as const) {
  test.describe(`${name}px`, () => {
    test.use({ viewport: { width, height: 900 } });
    test.skip(!DIR, "SHOTS_DIR を指定したときだけ撮る");

    test(`スクリーンショット ${name}px`, async ({ page }) => {
      test.setTimeout(240_000);
      await page.goto("/bio");
      await page.screenshot({ path: `${DIR}/${name}-top.png`, fullPage: true });
      await page.goto("/bio/sets/bio-kiso-mock-01");
      await page.getByRole("button", { name: "模擬試験を始める" }).click();
      await expect(page.getByTestId("question")).toBeVisible();
      const nav = page.getByRole("navigation", { name: "問題の一覧" }).getByRole("button");
      const n = await nav.count();
      for (let i = 0; i < n; i++) {
        await nav.nth(i).click();
        await expect(page.getByTestId("question")).toBeVisible();
        const rows = page.getByTestId("mark-row");
        for (let r = 0; r < (await rows.count()); r++) await rows.nth(r).getByRole("button").nth(r % 2).click();
        // 撮るのは最初の5問だけ（全部撮ると時間がかかりすぎるため）
        if (i < 5) await page.screenshot({ path: `${DIR}/${name}-q${i + 1}.png`, fullPage: true });
      }
      await page.getByRole("button", { name: "提出する", exact: true }).click();
      await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
      await expect(page.getByTestId("result")).toBeVisible();
      // 開くとボタンの名前が「解説を閉じる」に変わるので、残っている最初のものを順に押す
      const open = page.getByRole("button", { name: "解説を見る", exact: true });
      while ((await open.count()) > 0) await open.first().click();
      await page.screenshot({ path: `${DIR}/${name}-result.png`, fullPage: true });
    });

    test(`用語と記事のスクリーンショット ${name}px`, async ({ page }) => {
      for (const [file, path] of [
        ["words", "/words"],
        ["words-ch1", "/words/chapter/1"],
        ["word-atp", "/words/atp"],
        ["word-islets", "/words/islets-of-langerhans"],
        ["articles", "/articles"],
        ["article-overview", "/articles/kyotsu-kiso-overview"],
      ] as const) {
        await page.goto(`/bio${path}`); // 住所の頭 /bio を付けて開く（2026-12-21）
        // 図は画面に近づいてから読む（lazy）ので、下までスクロールして読み終わるのを待ってから撮る
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ path: `${DIR}/${name}-${file}.png`, fullPage: true });
      }
      await page.goto("/bio/words/cards?ch=2");
      await page.getByRole("button", { name: "カードを始める" }).click();
      await page.screenshot({ path: `${DIR}/${name}-cards-front.png` });
      await page.getByRole("button", { name: "めくる" }).click();
      await page.screenshot({ path: `${DIR}/${name}-cards-back.png` });
      await page.goto("/bio/words/quiz?ch=4");
      await page.getByRole("button", { name: "クイズを始める" }).click();
      await page.getByTestId("quiz-choice").nth(1).click();
      await page.screenshot({ path: `${DIR}/${name}-quiz.png`, fullPage: true });
      const og = await page.request.get("/bio/words/atp/opengraph-image");
      const fs = await import("node:fs");
      if (name === "1280") fs.writeFileSync(`${DIR}/og-atp.png`, await og.body());
    });

    test(`タブと1問ずつのスクリーンショット ${name}px`, async ({ page }) => {
      await page.goto("/bio");
      const entry = page.getByTestId("home-entry");
      await entry.getByRole("tab", { name: "章別の練習" }).click();
      await entry.screenshot({ path: `${DIR}/${name}-top-tab-practice.png` });
      await entry.getByRole("tab", { name: "1問ずつ" }).click();
      await entry.screenshot({ path: `${DIR}/${name}-top-tab-single.png` });
      await page.goto("/bio/single");
      await expect(page.getByTestId("single-setup-counts")).toContainText("この範囲の問題");
      const startButton = page.getByRole("button", { name: "開始する" });
      await expect(startButton).toBeEnabled();
      /*
        ボタンは、押せる・押せないが変わると、色の濃さを 0.15秒かけて変える（packages/ui の Button の transition）。
        変わる途中で撮ると、押せるのに薄い色（押せない色）に見えてしまうので、濃さが変わり終わるのを待ってから撮る。
      */
      await expect.poll(() => startButton.evaluate((e) => getComputedStyle(e).opacity)).toBe("1");
      await page.screenshot({ path: `${DIR}/${name}-single-setup.png`, fullPage: true });
      await page.getByRole("button", { name: "すべて外す" }).click();
      await expect(startButton).toBeDisabled();
      await expect.poll(() => startButton.evaluate((e) => getComputedStyle(e).opacity)).not.toBe("1");
      await page.waitForTimeout(300); // 薄い色に変わり終わるまで（0.15秒）待つ
      await page.screenshot({ path: `${DIR}/${name}-single-setup-none.png`, fullPage: true });
      await page.goto("/bio/single?field=1,3");
      await expect(page.getByTestId("single-setup-counts")).toContainText("この範囲の問題");
      await page.getByRole("button", { name: "開始する" }).click();
      await expect(page.getByTestId("question")).toBeVisible();
      await page.screenshot({ path: `${DIR}/${name}-single-solving.png`, fullPage: true });
      const rows = page.getByTestId("question").getByTestId("mark-row");
      for (let r = 0; r < (await rows.count()); r++) await rows.nth(r).getByRole("button").first().click();
      await page.getByRole("button", { name: "解答する" }).click();
      await expect(page.getByTestId("single-explanation")).toBeVisible();
      await page.screenshot({ path: `${DIR}/${name}-single-graded.png`, fullPage: true });
    });
  });
}
