/*
  ================================================================
  スマホのデザインの通し確認（2026-11-29 開発者の依頼「スマホではスマホのデザインに。PC はそのまま」）
  ================================================================
    1. スマホの幅（375px）では、ヘッダーが1段で、リンクは「メニュー」ボタンの中にある。
       ボタンで開け閉めでき（aria-expanded）、Esc で閉じるとフォーカスがボタンに戻り、リンクを押すと移って閉じる
    2. PC の幅（1280px）では、メニューボタンは出ず、ヘッダーにリンクが並ぶ（今までどおり）
    3. スマホの解答画面：問題番号の一覧は「一覧」ボタンで開く板に出て、番号を押すとその問題へ移って閉じる
    4. 「ホーム画面に追加」のボタン（packages/ui の InstallAppButton）は、ブラウザから「インストールできます」の知らせ
       （beforeinstallprompt）が来たときに、スマホのメニューの中に出て、押すとブラウザのインストールの画面（prompt()）を開く
  バックエンド（sandbox）がなくても動く（ゲストの画面だけを使う）。
*/
import { expect, test } from "@playwright/test";

test.describe("スマホの幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("ヘッダーは1段で、リンクはメニューボタンで開け閉めでき、Esc で閉じるとフォーカスがボタンに戻る", async ({ page }) => {
    await page.goto(("/aif"));
    const button = page.getByRole("button", { name: "メニュー" });
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    // ヘッダーのリンクの並び（PC 用）は隠れている
    await expect(page.getByRole("navigation", { name: "出題モード" })).toBeHidden();
    // ヘッダーが1段：サイトの名前とメニューボタンが同じ段に並ぶ（縦の位置が重なる）
    const banner = page.getByRole("banner");
    const brand = (await banner.getByRole("link").first().boundingBox())!;
    const btn = (await button.boundingBox())!;
    expect(btn.y).toBeLessThan(brand.y + brand.height);
    expect(brand.y).toBeLessThan(btn.y + btn.height);

    // 開く → メニューのリンクが見える
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    const menu = page.getByRole("navigation", { name: "メニュー" });
    for (const name of ["模擬試験", "分野別の練習", "1問ずつ", "解説記事", "ログイン"]) {
      await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
    }

    // Esc で閉じ、フォーカスがメニューボタンに戻る
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute("aria-expanded", "false");

    // リンクを押すと、その画面へ移り、メニューは閉じる
    await button.click();
    await menu.getByRole("link", { name: "分野別の練習", exact: true }).click();
    await expect(page).toHaveURL(/\/practice$/);
    await expect(menu).toBeHidden();
  });

  test("解答画面：問題番号の一覧は「一覧」ボタンで開き、番号を押すとその問題へ移って閉じる", async ({ page }) => {
    await page.goto("/aif/sets/aif-p1-01");
    await page.getByRole("button", { name: "練習を始める" }).click();
    await expect(page.getByTestId("question")).toBeVisible();
    const grid = page.getByRole("navigation", { name: "問題番号の一覧" });
    await expect(grid).toBeHidden();
    await page.getByRole("button", { name: "一覧", exact: true }).click();
    await expect(grid).toBeVisible();
    await grid.getByRole("button", { name: /^問5（/ }).click();
    await expect(grid).toBeHidden();
    await expect(page.getByText("問5 / 10")).toBeVisible();
  });

  test("「ホーム画面に追加」：インストールできるとき、メニューの中にボタンが出て、押すとインストールの画面を開く", async ({ page }) => {
    /*
      Playwright の Chromium では、ブラウザが beforeinstallprompt を出さないことが多いので、
      addInitScript（ページの読み込みの最初に動くスクリプト）で、同じ形のイベントを送る関数 __firePrompt を用意しておく。
      prompt() が呼ばれたら、window.__prompted に印を付ける。
      送るのはメニューを開いたあと（画面の部品が動き出し、知らせを受け取れるようになってから）にする
    */
    await page.addInitScript(() => {
      (window as unknown as { __firePrompt: () => void }).__firePrompt = () => {
        const e = new Event("beforeinstallprompt", { cancelable: true }) as Event & {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: string }>;
        };
        e.prompt = async () => {
          (window as unknown as { __prompted: boolean }).__prompted = true;
        };
        e.userChoice = Promise.resolve({ outcome: "dismissed" });
        window.dispatchEvent(e);
      };
    });
    await page.goto(("/aif"));
    await page.getByRole("button", { name: "メニュー" }).click();
    await expect(page.getByTestId("mobile-menu")).toBeVisible();
    await page.evaluate(() => (window as unknown as { __firePrompt: () => void }).__firePrompt());
    const install = page.getByTestId("mobile-menu").getByRole("button", { name: /ホーム画面に追加/ });
    await expect(install).toBeVisible();
    await install.click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __prompted?: boolean }).__prompted)).toBe(true);
  });
});

test.describe("PC の幅（1280px）", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("メニューボタンは出ず、ヘッダーにリンクが並ぶ（今までどおり）", async ({ page }) => {
    await page.goto(("/aif"));
    await expect(page.getByRole("button", { name: "メニュー" })).toBeHidden();
    const nav = page.getByRole("navigation", { name: "出題モード" });
    await expect(nav.getByRole("link", { name: "模擬試験" })).toBeVisible();
    await expect(page.getByRole("banner").getByRole("link", { name: "ログイン", exact: true })).toBeVisible();
  });
});
