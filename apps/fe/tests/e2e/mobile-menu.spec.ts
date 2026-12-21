/*
  ================================================================
  スマホのヘッダーの「メニュー」と、「ホーム画面に追加」のボタン（2026-11-29 スマホのデザイン）
  ================================================================
  スマホの幅（640px 未満）では、ヘッダーを「ロゴ」と「メニュー」ボタンの1段にし、
  出題モードのリンクやログインは、開け閉めするメニューの中に並べます（src/components/MobileMenu.tsx）。
  ここでは、次のことを確かめます。
    1. メニューの開け閉め：aria-expanded が切り替わる、開くと最初のリンクにフォーカスが移る、
       Esc で閉じてボタンにフォーカスが戻る、外を押すと閉じる、リンクを押すと移動して閉じる
    2. PC の幅（1280px）では、メニューのボタンは出ず、今までどおりリンクがヘッダーに並ぶ
    3. 「ホーム画面に追加」のボタン（共通の部品 InstallAppButton）：
       ブラウザの「インストールできます」の知らせ（beforeinstallprompt）が来ると、スマホのメニューの中にボタンが出て、
       押すとブラウザのインストールの画面（prompt()）が開く。PC の幅では出ない（開発者の決め「スマホの場合のみ」）。
       Playwright の Chromium では、この知らせはふつう来ないので、page.addInitScript（ページの読み込み前に動かす処理）で
       にせものの知らせを用意し、画面の準備ができてから送ります。
  ログインは使わないので、公開された画面（E2E_BASE_URL）にも当てられます。
*/
import { expect, test, type Page } from "@playwright/test";

/**
 * にせものの「インストールできます」の知らせ（beforeinstallprompt）を用意する。
 * window.__fireInstallPrompt() を呼ぶと知らせが送られ、prompt() が呼ばれると window.__promptCalled が true になる。
 */
async function prepareFakeInstallPrompt(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __promptCalled: boolean; __fireInstallPrompt: () => void };
    w.__promptCalled = false;
    w.__fireInstallPrompt = () => {
      const e = new Event("beforeinstallprompt", { cancelable: true }) as Event & {
        prompt: () => Promise<void>;
        userChoice: Promise<{ outcome: string }>;
      };
      e.prompt = async () => {
        w.__promptCalled = true;
      };
      e.userChoice = Promise.resolve({ outcome: "dismissed" });
      window.dispatchEvent(e);
    };
  });
}

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 740 } });

  test("メニューを開け閉めでき、リンクで移動できる（aria-expanded・フォーカス・Esc・外を押す）", async ({ page }) => {
    await page.goto("/fe/mock");
    const header = page.getByRole("banner");
    const button = header.getByRole("button", { name: "メニュー" });
    const menu = page.getByTestId("mobile-menu");

    // はじめは閉じている。PC 用の「出題モード」のリンクの行も、スマホでは出ていない
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeHidden();
    await expect(header.getByRole("navigation", { name: "出題モード" })).toBeHidden();

    // 開くと、出題モードとログインのリンクが並び、最初のリンクにフォーカスが移る
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(menu).toBeVisible();
    for (const name of ["模擬試験", "練習", "1問ずつ", "擬似言語を動かす", "ログイン・新規登録"]) {
      await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
    }
    await expect(menu.getByRole("link", { name: "模擬試験", exact: true })).toBeFocused();
    // 今いるページ（/mock）には aria-current が付く
    await expect(menu.getByRole("link", { name: "模擬試験", exact: true })).toHaveAttribute("aria-current", "page");

    // Esc で閉じ、フォーカスはメニューのボタンに戻る
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();

    // メニューの外（画面の下のほうの本文。メニューは上に重なって出るので、そこは隠れていない）を押しても閉じる
    await button.click();
    await expect(menu).toBeVisible();
    await page.mouse.click(20, 700);
    await expect(menu).toBeHidden();

    // リンクを押すと、その画面へ移り、メニューは閉じる
    await button.click();
    await menu.getByRole("link", { name: "練習", exact: true }).click();
    await expect(page).toHaveURL(/\/practice$/);
    await expect(menu).toBeHidden();
    await expect(button).toHaveAttribute("aria-expanded", "false");

    // ヘッダーは1段で、横にはみ出さない
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("「ホーム画面に追加」：インストールの知らせが来ると、メニューの中にボタンが出て、押すとインストールの画面が開く", async ({
    page,
  }) => {
    await prepareFakeInstallPrompt(page);
    await page.goto("/fe/mock");
    const button = page.getByRole("banner").getByRole("button", { name: "メニュー" });
    await expect(button).toBeVisible();

    // 知らせが来る前は、ボタンは出ていない（追加できないブラウザでは何も出さない）
    await button.click();
    const menu = page.getByTestId("mobile-menu");
    await expect(menu.getByRole("button", { name: /ホーム画面に追加/ })).toHaveCount(0);

    // 知らせを送ると、ボタンが出る。押すと prompt() が呼ばれる
    await page.evaluate(() => (window as unknown as { __fireInstallPrompt: () => void }).__fireInstallPrompt());
    const install = menu.getByRole("button", { name: /ホーム画面に追加/ });
    await expect(install).toBeVisible();
    await install.click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __promptCalled: boolean }).__promptCalled)).toBe(true);
    // 知らせは1回しか使えないので、使ったらボタンは消える
    await expect(install).toHaveCount(0);
  });
});

test.describe("PC の幅（1280px）", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("メニューのボタンは出ず、出題モードのリンクがヘッダーに並ぶ。「ホーム画面に追加」も出ない", async ({ page }) => {
    await prepareFakeInstallPrompt(page);
    await page.goto("/fe/mock");
    const header = page.getByRole("banner");
    await expect(header.getByRole("navigation", { name: "出題モード" })).toBeVisible();
    await expect(header.getByRole("link", { name: "ログイン・新規登録" })).toBeVisible();
    await expect(header.getByRole("button", { name: "メニュー" })).toBeHidden();

    // 知らせが来ても、PC の幅では「ホーム画面に追加」は出さない（開発者の決め「スマホの場合のみ」）
    await page.evaluate(() => (window as unknown as { __fireInstallPrompt: () => void }).__fireInstallPrompt());
    // （getByRole は、画面に出ていないもの〈display: none〉を数えないので、0個なら見えていない）
    await expect(page.getByRole("button", { name: /ホーム画面に追加/ })).toHaveCount(0);
  });
});
