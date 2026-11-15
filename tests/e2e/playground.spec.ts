/*
  ================================================================
  擬似言語を動かす画面（/playground）の確認
  ================================================================
  ログインしていない人（ゲスト）が、擬似言語のプログラムを実行できることを確かめます。
    1. 見本を選んで実行すると、出力とトレース表が出る
    2. 文法の誤りは、行番号つきのエラーになり、残りの回数が減らない
    3. 終わらない繰返しは、途中で止まって知らせる
    4. 関数を選んで引数を入れると、戻り値が出る
    5. 5回実行すると、6回目は押せず、料金プランへの案内が出る
    6. 保存してある日付が昨日なら、また実行できる（日付が変わったら数え直す）
    7. Tab キーで字下げが入り、Esc のあとの Tab では欄の外へ移れる
    8. アクセシビリティの重大な問題がなく、スマホ幅で横にはみ出さない

  ゲストのままで確かめられるので、テスト用の利用者は使いません。
  有料会員は回数の制限がないこと（ログインが要る）は、単体テスト（shared/playground-limit.test.ts）で確かめます。
  テストは1つずつ新しいブラウザ（空の localStorage）で始まるので、回数はどのテストも「残り5回」から始まります。
*/
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { addDays, jstDate } from "../../shared/date";
import { RUNS_KEY } from "../../src/lib/playground-storage";

/** 「実行する」ボタン */
const runButton = (page: Page) => page.getByRole("button", { name: "実行する" });
/** 残りの回数の表示 */
const remaining = (page: Page) => page.getByTestId("playground-remaining");
/** プログラムを書く欄 */
const editor = (page: Page) => page.getByLabel("プログラム", { exact: true });

/**
 * 画面を開いて、操作できるようになるまで待つ。
 *
 * ページが出た直後は、ボタンや選択欄がまだ動かないことがあります（ハイドレーション＝サーバーが作った HTML に、
 * ブラウザ側で「押したら動く」しくみを結び付ける処理が、終わっていないため）。
 * 残りの回数は、ハイドレーションが終わり、ログインの状態が分かってから出るので、それを目印に待ちます。
 */
async function openPlayground(page: Page) {
  await page.goto("/playground");
  await expect(page.getByRole("heading", { level: 1, name: "擬似言語を動かす" })).toBeVisible();
  await expect(remaining(page)).toHaveText("今日の残り：5回");
}

/**
 * 「実行する」を押して、その回の結果が出るまで待つ。
 *
 * @param n 何回目の実行か（画面の「◯回目の実行」の表示で、結果が出たことを確かめる）
 */
async function run(page: Page, n: number) {
  /*
    toPass ＝ 中の確認が通るまで、少し待ってはやり直す Playwright の機能。
    押したのにまだ動かなかった（ハイドレーションの前だった）ときに、もう一度押すために使います。
    すでに結果が出ていれば押さないので、1回の run で2回実行してしまうことはありません。
  */
  const status = page.getByTestId("playground-status");
  await expect(async () => {
    if (!(await status.textContent())?.startsWith(`${n}回目の実行`)) await runButton(page).click();
    await expect(status).toContainText(`${n}回目の実行`, { timeout: 1000 });
  }).toPass();
}

test("見本を選んで実行すると、出力とトレース表が出て、残りの回数が1回減る", async ({ page }) => {
  await openPlayground(page);
  await page.getByLabel("見本のプログラム").selectOption("bubble");
  await expect(editor(page)).toHaveValue(/narabi/);
  await run(page, 1);

  // 出力：小さい順に並んだ配列
  await expect(page.getByTestId("playground-output")).toHaveText("{1, 2, 5, 6, 9}");
  // トレース表：変数の名前が列の見出しになり、実行した行が並ぶ
  const trace = page.getByTestId("playground-trace");
  await expect(trace.getByRole("columnheader", { name: "narabi" })).toBeVisible();
  await expect(trace.getByRole("columnheader", { name: "kawatta" })).toBeVisible();
  expect(await trace.getByRole("row").count()).toBeGreaterThan(10);
  await expect(page.getByTestId("playground-status")).toContainText("最後まで実行しました");

  await expect(remaining(page)).toHaveText("今日の残り：4回");
});

test("文法の誤りは、行番号つきのエラーになり、残りの回数が減らない", async ({ page }) => {
  await openPlayground(page);
  // endif を書き忘れたプログラム
  await editor(page).fill(["整数型: x ← 1", "if (x = 1)", "  x を出力する"].join("\n"));
  await run(page, 1);

  const error = page.getByTestId("playground-error");
  await expect(error).toContainText("文法の誤り");
  await expect(error).toContainText(/\d+行目：/);
  // プログラムの欄の、その行に印（×）が付く
  await expect(page.locator("[data-error-line]")).toHaveCount(1);
  await expect(page.locator("[data-error-line]")).toContainText("×");
  // 実行していないので、出力とトレース表は出ない
  await expect(page.getByTestId("playground-trace")).toHaveCount(0);

  await expect(remaining(page)).toHaveText("今日の残り：5回");

  // プログラムを書き換えると、行の印は消える（行がずれて、ちがう行を指さないように）
  await editor(page).fill("整数型: x ← 1\nx を出力する");
  await expect(page.locator("[data-error-line]")).toHaveCount(0);
});

test("終わらない繰返しは、途中で止まって知らせる（そこまでのトレース表は出る）", async ({ page }) => {
  await openPlayground(page);
  await page.getByLabel("見本のプログラム").selectOption("infinite-loop");
  await run(page, 1);

  const error = page.getByTestId("playground-error");
  await expect(error).toContainText("上限を超えたので、止めました");
  await expect(error).toContainText(/\d+行目/);
  await expect(page.getByTestId("playground-status")).toContainText("途中で止まりました");
  // トレース表は長いので、最初の200行だけ出て、「続きを表示」で増やせる
  const trace = page.getByTestId("playground-trace");
  await expect(trace.getByRole("row")).toHaveCount(201); // 見出しの1行 ＋ 200行
  await page.getByRole("button", { name: "続きを表示" }).click();
  await expect(trace.getByRole("row")).toHaveCount(401);

  // 実行はしたので、回数は1回減る
  await expect(remaining(page)).toHaveText("今日の残り：4回");
});

test("関数を選んで引数を入れると、戻り値が出る。引数が読めないときは、実行せずに知らせる", async ({ page }) => {
  await openPlayground(page);
  await page.getByLabel("見本のプログラム").selectOption("gcd");
  // 見本を選ぶと、呼ぶ関数と引数の見本が入る
  await expect(page.getByLabel("どれを実行するか")).toHaveValue("gcd");
  const args = page.getByLabel(/^引数/);
  await expect(args).toHaveValue("84, 36");

  // 引数を書きまちがえると、実行せずに知らせる（回数は減らない）
  await args.fill("84 36");
  await runButton(page).click();
  await expect(page.getByTestId("playground-args-error")).toContainText("引数が読めませんでした");
  await expect(remaining(page)).toHaveText("今日の残り：5回");

  // 正しく書き直すと、戻り値が出る：gcd(48, 18) = 6
  await args.fill("48, 18");
  await run(page, 1);
  await expect(page.getByTestId("playground-return")).toHaveText("戻り値：6");
  await expect(remaining(page)).toHaveText("今日の残り：4回");
});

test("5回実行すると、6回目は押せず、料金プランへの案内が出る。日付が変わると、また実行できる", async ({ page }) => {
  await openPlayground(page);
  for (let n = 1; n <= 5; n++) {
    await run(page, n);
    await expect(remaining(page)).toHaveText(`今日の残り：${5 - n}回`);
  }

  // 6回目は押せない
  await expect(runButton(page)).toBeDisabled();
  const limit = page.getByTestId("playground-limit");
  await expect(limit).toContainText("今日の無料の実行回数（5回）を使い切りました。明日また使えます。有料プランなら何回でも実行できます。");
  await expect(limit.getByRole("link", { name: "料金プランを見る" })).toHaveAttribute("href", "/pricing");

  // 開き直しても、今日のうちは使い切ったまま（回数はブラウザに保存されている）
  await page.reload();
  await expect(remaining(page)).toHaveText("今日の残り：0回");
  await expect(runButton(page)).toBeDisabled();

  /*
    保存してある日付を「昨日」に書き換えて開き直す ＝ 日付が変わったのと同じ状態。
    日付は日本の日付で数えるので、テストでも同じ関数（jstDate）で昨日を求める。
  */
  const yesterday = addDays(jstDate(new Date()), -1);
  await page.evaluate(
    ([key, value]) => window.localStorage.setItem(key, value),
    [RUNS_KEY, JSON.stringify({ date: yesterday, count: 5 })],
  );
  await page.reload();
  await expect(remaining(page)).toHaveText("今日の残り：5回");
  await expect(page.getByTestId("playground-limit")).toHaveCount(0);
  await run(page, 1);
  await expect(remaining(page)).toHaveText("今日の残り：4回");
});

test("書いたプログラムは、開き直しても残っている", async ({ page }) => {
  await openPlayground(page);
  await editor(page).fill('"こんにちは" を出力する');
  await page.reload();
  await expect(editor(page)).toHaveValue('"こんにちは" を出力する');
  await run(page, 1);
  await expect(page.getByTestId("playground-output")).toHaveText("こんにちは");
});

test("Tab キーで字下げが入り、Esc のあとの Tab では、欄の外へ移れる", async ({ page }) => {
  await openPlayground(page);
  await editor(page).fill("");
  await editor(page).focus();
  await page.keyboard.press("Tab");
  await expect(editor(page)).toHaveValue("  ");
  await expect(editor(page)).toBeFocused();

  // キーボードだけの人が欄から出られなくならないための逃げ道
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await expect(editor(page)).not.toBeFocused();
  await expect(editor(page)).toHaveValue("  ");
});

test("実行の前とあとの画面に、アクセシビリティの重大な問題がなく、スマホ幅で横にはみ出さない", async ({ page }) => {
  /*
    axe ＝ 画面を自動で調べて、読み上げソフトで使えない・色の差が足りない、などの問題を見つける道具。
    重大度が serious・critical のものを 0 件にします（tests/e2e/sns-question.spec.ts と同じ基準）。
  */
  const seriousIssues = async () => {
    const results = await new AxeBuilder({ page }).analyze();
    return results.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id}（${v.impact}・${v.nodes.length}件）：${v.help}`);
  };
  // 横にはみ出した幅（px）。0 なら、横スクロールが出ていない
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  await page.setViewportSize({ width: 375, height: 800 });
  await openPlayground(page);
  // 折りたたんである「対応している書き方」も、開いた状態で調べる
  await page.getByText("書き方の一覧を開く").click();
  expect(await seriousIssues()).toEqual([]);
  expect(await overflow()).toBe(0);

  // 実行のあと：出力と、横に長いトレース表が出た状態
  await page.getByLabel("見本のプログラム").selectOption("bubble");
  await run(page, 1);
  await expect(page.getByTestId("playground-trace")).toBeVisible();
  expect(await seriousIssues()).toEqual([]);
  expect(await overflow()).toBe(0);

  // エラーが出た状態（関数を選ぶ欄・引数の欄も出ている）
  await page.getByLabel("見本のプログラム").selectOption("infinite-loop");
  await run(page, 1);
  await expect(page.getByTestId("playground-error")).toBeVisible();
  expect(await seriousIssues()).toEqual([]);
  expect(await overflow()).toBe(0);

  // 使い切った状態（料金プランへの案内）
  for (let n = 2; n <= 4; n++) await run(page, n);
  await expect(page.getByTestId("playground-limit")).toBeVisible();
  expect(await seriousIssues()).toEqual([]);
  expect(await overflow()).toBe(0);
});

test("sitemap.xml とフッターに、このページへの入口がある", async ({ page, request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("/playground</loc>");

  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "擬似言語を動かす" }).click();
  await expect(page).toHaveURL("/playground");
});
