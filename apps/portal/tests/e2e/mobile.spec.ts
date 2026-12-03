/*
  ================================================================
  スマホの見た目の通し確認（入口のサイト。2026-11-29 開発者の依頼「スマホの場合はスマホのデザインに」）
  ================================================================
    1. スマホの幅（375px）では、ヘッダーが「サイトの名前」と「メニュー」ボタンの1段になる。
       メニューは押すと開き（aria-expanded が true）、Esc で閉じてフォーカスがボタンに戻る。リンクを押して画面が移ると閉じる
    2. 「ホーム画面に追加」：ブラウザから beforeinstallprompt（インストールできます、の知らせ）が来ると、
       メニューの中にボタンが出て、押すとブラウザのインストールの画面（prompt()）が呼ばれる
    3. トップの「基本情報と AWS AI の比べ方」は、スマホでは試験ごとのカード、PC では表になる
    4. PC の幅（1280px）では、メニューボタンも「ホーム画面に追加」も出ない（PC の見た目は変えない決まり）

  ゲストの画面だけを使います（ログイン状態の確認で、手元の API を呼ぶ。playwright.config.ts が動かす）。
  Playwright の Chromium は、ふつうは beforeinstallprompt を出さないので、
  page.addInitScript（ページの読み込みの前に動かすスクリプト）で、にせの知らせを出す関数を用意して確かめます。
*/
// test・expect は、テストごとに別の送り元の IP を名乗る準備をしたもの（./fixtures.ts。手元の API の回数の制限のため）
import { expect, test } from "./fixtures";

test.describe("スマホの幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("ヘッダーは1段で、メニューを開け閉めできる（Esc で閉じる・画面が移ると閉じる）", async ({ page }) => {
    await page.goto("/");
    const header = page.locator("header").first();
    const button = page.getByRole("button", { name: "メニュー" });
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    // 1段（ヘッダーの高さが、ボタン1つ分＋上下の余白に収まる）
    expect((await header.boundingBox())!.height).toBeLessThan(70);
    // PC のリンクの並びは隠れている
    await expect(page.getByRole("navigation", { name: "サイトの案内" })).toBeHidden();

    const menu = page.getByTestId("mobile-menu");
    await expect(menu).toBeHidden();
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("link", { name: "運営者について" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "ログイン" })).toBeVisible();
    // 押す場所の高さは 44px 以上
    expect((await menu.getByRole("link", { name: "運営者について" }).boundingBox())!.height).toBeGreaterThanOrEqual(44);

    // Esc で閉じて、フォーカスがメニューボタンに戻る
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();

    // リンクを押して画面が移ると閉じる
    await button.click();
    await menu.getByRole("link", { name: "運営者について" }).click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(menu).toBeHidden();
    await expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("「ホーム画面に追加」：知らせが来るとメニューにボタンが出て、押すと prompt() が呼ばれる", async ({ page }) => {
    // にせの beforeinstallprompt を出す関数と、prompt() が呼ばれた回数の記録を、ページに用意しておく
    await page.addInitScript(() => {
      const w = window as unknown as { __prompted: number; __fireInstall: () => void };
      w.__prompted = 0;
      w.__fireInstall = () => {
        const e = new Event("beforeinstallprompt", { cancelable: true }) as Event & {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: string }>;
        };
        e.prompt = async () => {
          w.__prompted += 1;
        };
        e.userChoice = Promise.resolve({ outcome: "dismissed" });
        window.dispatchEvent(e);
      };
    });
    await page.goto("/");
    const menu = page.getByTestId("mobile-menu");
    await page.getByRole("button", { name: "メニュー" }).click();
    const install = menu.getByRole("button", { name: /ホーム画面に追加/ });
    // 画面の部品が知らせを待ち始める（React がページを動かせる状態になる）までは届かないので、ボタンが出るまで出し直す
    await expect(async () => {
      await page.evaluate(() => (window as unknown as { __fireInstall: () => void }).__fireInstall());
      await expect(install).toBeVisible({ timeout: 1000 });
    }).toPass();
    await install.click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __prompted: number }).__prompted)).toBe(1);
    // 知らせは1回しか使えないので、使ったらボタンは消える
    await expect(install).toBeHidden();
  });

  test("トップの「基本情報と AWS AI の比べ方」は、試験ごとのカードになる（表は隠れる）", async ({ page }) => {
    await page.goto("/");
    // 比べる表はたたんであるので、開いてから確かめる
    // 比べる表は2つある（2026-12-03 に「AWS 認定の比べ方」を足した。同じ日に AIB を足して4つ）ので、開いた欄の中だけで探す
    const fold = page.getByRole("group").filter({ hasText: "基本情報と AWS AI の比べ方" });
    await fold.locator("summary").click();
    const cards = fold.getByTestId("compare-cards");
    await expect(cards).toBeVisible();
    await expect(cards.getByRole("heading", { name: "AWS 認定 AI プラクティショナー" })).toBeVisible();
    await expect(cards).toContainText("100〜1,000 のスコアで700以上");
    await expect(fold.getByTestId("compare-table")).toBeHidden();
    // AWS 認定の4つの比べ方（列が5つ）も、スマホではカードになり、横にはみ出さない
    // よくある質問の答えにも同じ言葉があるので、見出し（summary）でしぼる
    const aws = page.locator("details").filter({ has: page.locator("summary", { hasText: "AWS 認定の4つの比べ方" }) });
    await aws.locator("summary").click();
    await expect(aws.getByTestId("compare-cards").getByRole("heading", { name: "ソリューションアーキテクト アソシエイト" })).toBeVisible();
    await expect(aws.getByTestId("compare-cards").getByRole("heading", { name: "AI Business Strategist" })).toBeVisible();
    // ページが横にはみ出していない
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
});

test.describe("PC の幅（1280px）", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("メニューボタン・「ホーム画面に追加」・比べ方のカードは出ず、今までどおりの表とリンクが出る", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "サイトの案内" })).toBeVisible();
    await expect(page.getByRole("button", { name: "メニュー" })).toBeHidden();
    await expect(page.getByRole("button", { name: /ホーム画面に追加/ })).toHaveCount(0);
    const fold = page.getByRole("group").filter({ hasText: "基本情報と AWS AI の比べ方" });
    await fold.locator("summary").click();
    await expect(fold.getByTestId("compare-cards")).toBeHidden();
    await expect(fold.getByTestId("compare-table")).toBeVisible();
  });
});
