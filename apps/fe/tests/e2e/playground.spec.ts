/*
  ================================================================
  擬似言語を動かす画面（/playground）の確認
  ================================================================
  ログインしていない人（ゲスト）が、擬似言語のプログラムを実行できることを確かめます。
    1. 見本を選んで実行すると、出力とトレース表が出る
    2. 文法の誤りは、行番号つきのエラーになり、「実行しませんでした」と知らせる
    3. 終わらない繰返しは、途中で止まって知らせる
    4. 関数を選んで引数を入れると、戻り値が出る（インスタンス・小数も、トレース表と同じ形で出る）
    5. 何回でも続けて実行できる（回数の制限や、料金プランへの案内は出ない）
    6. Tab キーで字下げが入り、Esc のあとの Tab では欄の外へ移れる
    7. アクセシビリティの重大な問題がなく、スマホ幅で横にはみ出さない
    8. 「Python から訳す」のタブ：見本の Python を訳すと擬似言語が出る。
       「実行欄に入れる」で実行の欄に入り、実行すると出力が出る。訳せない書き方は行番号つきのエラーになる。
       このタブでも、アクセシビリティの重大な問題がなく、スマホ幅で横にはみ出さない
    9. 見本は分野ごとにまとまって（<optgroup>）並び、「クラスとリスト」の見本（クラス: 名前）を選んで実行すると出力が出る。
       選んだ見本の「見どころ」が選択欄の下に出る。スマホ幅で横にはみ出さない（2026-11-21 に追加）

  2026-11-16 に有料プランをやめたので、以前あった「ゲストは1日5回まで」の制限はなくしました
  （残りの回数の表示・使い切ったときの案内も、画面から外しています。以前の版はブランチ paid-version にあります）。

  ゲストのままで確かめられるので、テスト用の利用者は使いません。
*/
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";


/** 「実行する」ボタン */
const runButton = (page: Page) => page.getByRole("button", { name: "実行する" });
/** プログラムを書く欄 */
const editor = (page: Page) => page.getByLabel("プログラム", { exact: true });

/**
 * 画面を開いて、操作できるようになるまで待つ。
 *
 * ページが出た直後は、ボタンや選択欄がまだ動かないことがあります（ハイドレーション＝サーバーが作った HTML に、
 * ブラウザ側で「押したら動く」しくみを結び付ける処理が、終わっていないため）。
 「実行する」ボタンは、ハイドレーションが終わり、保存してあったプログラムを読み終えてから押せるようになる
 * （PlaygroundScreen.tsx の canRun）ので、ボタンが押せるようになるのを目印に待ちます。
 */
async function openPlayground(page: Page) {
  await page.goto("/fe/playground");
  await expect(page.getByRole("heading", { level: 1, name: "擬似言語を動かす" })).toBeVisible();
  await expect(runButton(page)).toBeEnabled();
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

test("見本を選んで実行すると、出力とトレース表が出る", async ({ page }) => {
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
});

test("見本は分野ごとに並び、「クラスとリスト」のクラスの見本を選んで実行すると出力が出る（スマホ幅）", async ({ page }) => {
  // 横にはみ出した幅（px）。0 なら、横スクロールが出ていない
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.setViewportSize({ width: 375, height: 800 });
  await openPlayground(page);

  const select = page.getByLabel("見本のプログラム");
  // 分野ごとのまとまり（optgroup）があり、「クラスとリスト」の中にクラスの見本がある
  const classGroup = select.locator('optgroup[label="クラスとリスト"]');
  await expect(classGroup).toHaveCount(1);
  await expect(classGroup.locator('option[value="class-list"]')).toHaveCount(1);
  await expect(select.locator('optgroup[label="探索と整列"] option')).toHaveCount(4);

  await select.selectOption("class-list");
  await expect(editor(page)).toHaveValue(/クラス: Node/);
  // 選んだ見本の見どころが、選択欄の下に出て、選択欄の説明として結ばれている（aria-describedby）
  const point = page.getByTestId("playground-sample-point");
  await expect(point).toContainText("見どころ：");
  const pointId = await point.getAttribute("id");
  await expect(select).toHaveAttribute("aria-describedby", pointId!);

  await run(page, 1);
  // 先頭から tsugi をたどって、つないだ順に出力される
  await expect(page.getByTestId("playground-output").getByRole("listitem")).toHaveText(["にんじん", "たまねぎ", "じゃがいも"]);
  expect(await overflow()).toBe(0);

  // 自分で書き換えると「（自分で書いたプログラム）」に戻り、見どころは消える
  await editor(page).fill("整数型: x ← 1\nx を出力する");
  await expect(select).toHaveValue("");
  await expect(point).toHaveCount(0);
  await expect(select).not.toHaveAttribute("aria-describedby", /.+/);
});

test("文法の誤りは、行番号つきのエラーになり、「実行しませんでした」と知らせる", async ({ page }) => {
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
  /*
    文法の誤りのときは、実行を始めていないので「途中で止まりました」ではなく「実行しませんでした」と伝える
    （PlaygroundScreen.tsx の statusText）。エラーの枠にも、直せば実行できることを書く
  */
  await expect(page.getByTestId("playground-status")).toHaveText("1回目の実行：文法の誤りがあるので、実行しませんでした。");
  await expect(error).toContainText("文法の誤りがあるので、実行していません。誤りを直すと、実行できます。");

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
});

test("関数を選んで引数を入れると、戻り値が出る。引数が読めないときは、実行せずに知らせる", async ({ page }) => {
  await openPlayground(page);
  await page.getByLabel("見本のプログラム").selectOption("gcd");
  // 見本を選ぶと、呼ぶ関数と引数の見本が入る
  await expect(page.getByLabel("どれを実行するか")).toHaveValue("gcd");
  const args = page.getByLabel(/^引数/);
  await expect(args).toHaveValue("84, 36");

  // 引数を書きまちがえると、実行せずに知らせる（実行していないので、結果の欄は「まだ実行していません」のまま）
  await args.fill("84 36");
  await runButton(page).click();
  await expect(page.getByTestId("playground-args-error")).toContainText("引数が読めませんでした");
  await expect(page.getByTestId("playground-status")).toContainText("まだ実行していません");

  // 正しく書き直すと、戻り値が出る：gcd(48, 18) = 6
  await args.fill("48, 18");
  await run(page, 1);
  await expect(page.getByTestId("playground-return")).toHaveText("戻り値：6");
});

test("インスタンスや小数を返す関数の戻り値は、トレース表と同じ形で出る（[object Object] にならない）", async ({ page }) => {
  await openPlayground(page);
  await editor(page).fill(
    ["クラス: P", "  整数型: v", "○P: mk()", "  P: p ← P()", "  p.v ← 3", "  return p", "○実数型: f()", "  return 0.1 + 0.2"].join("\n"),
  );
  await page.getByLabel("どれを実行するか").selectOption("mk");
  await run(page, 1);
  await expect(page.getByTestId("playground-return")).toHaveText("戻り値：P{v: 3}");

  await page.getByLabel("どれを実行するか").selectOption("f");
  await run(page, 2);
  await expect(page.getByTestId("playground-return")).toHaveText("戻り値：0.3");
});

test("何回でも続けて実行できる（回数の制限や、料金プランへの案内は出ない）", async ({ page }) => {
  /*
    以前は、ゲストは1日5回までで、6回目は押せませんでした。制限をなくしたので、
    以前の上限を超える7回まで続けて実行し、毎回結果が出て、ボタンが押せるままであることを確かめます。
  */
  await openPlayground(page);
  for (let n = 1; n <= 7; n++) {
    await run(page, n);
    await expect(runButton(page)).toBeEnabled();
  }
  await expect(page.getByTestId("playground-status")).toContainText("7回目の実行：");
  // 料金プランへの案内（以前の /pricing へのリンク）は、どこにも出ない
  await expect(page.locator('a[href="/fe/pricing"]')).toHaveCount(0);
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
});

/*
  トレース表の「どこ」の列と、値が変わったセルの印（2026-11-21 に追加。TraceTable.tsx）。
  再帰で同じ名前の変数が呼出しごとに別の値になるのを見分けられること、どこで値が変わったかが分かることを確かめます。
*/
test("トレース表：再帰の gcd を実行すると、「どこ」の列に何段目の呼出しかが出る", async ({ page }) => {
  await openPlayground(page);
  await page.getByLabel("見本のプログラム").selectOption("gcd");
  await run(page, 1);
  const trace = page.getByTestId("playground-trace");
  await expect(trace.getByRole("columnheader", { name: "どこ" })).toBeVisible();
  // gcd(84, 36) → gcd(36, 12) → gcd(12, 0) と、自分自身を呼び直すので、1段目から3段目まで出る
  const where = trace.getByTestId("trace-where");
  await expect(where.filter({ hasText: "gcd（1段目）" }).first()).toBeVisible();
  await expect(where.filter({ hasText: "gcd（2段目）" }).first()).toBeVisible();
  await expect(where.filter({ hasText: "gcd（3段目）" }).first()).toBeVisible();
  // 表の上の説明に、for の行の値の読み方が書いてある
  await expect(page.getByText("for の行の変数は、次の回の値に変わったあとの値です。", { exact: false })).toBeVisible();
});

test("トレース表：バブルソートを実行すると、値が変わったセルに「（変わった）」の印が付く", async ({ page }) => {
  await openPlayground(page);
  await page.getByLabel("見本のプログラム").selectOption("bubble");
  await run(page, 1);
  const trace = page.getByTestId("playground-trace");
  // 主プログラムだけのプログラムなので、「どこ」はすべて「主」
  await expect(trace.getByTestId("trace-where").first()).toHaveText("主");
  // 値が変わったセルには、読み上げ用の「（変わった）」の文字と、目印の属性が付く
  const changed = trace.locator('td[data-changed="true"]');
  expect(await changed.count()).toBeGreaterThan(0);
  await expect(changed.first()).toContainText("（変わった）");
  // 印の付いていないセルもある（全部のセルに付いていたら、目立たせる意味がない）
  expect(await trace.locator("td:not([data-changed])").count()).toBeGreaterThan(await changed.count());
});

test("トレース表：関数から戻って代入した行は、呼ぶ前の行と比べて印が付く（別の呼出しの行とは比べない）", async ({ page }) => {
  await openPlayground(page);
  // fib(2) は fib(1) と fib(0) を同じ段で続けて呼ぶ。r に結果を代入する行は、すぐ上の行が fib の中になる
  await editor(page).fill(
    [
      "○整数型: fib(整数型: n)",
      "  if (n ≦ 1)",
      "    return n",
      "  endif",
      "  return fib(n − 1) + fib(n − 2)",
      "整数型: r ← 0",
      "r ← fib(2)",
    ].join("\n"),
  );
  await run(page, 1);
  const trace = page.getByTestId("playground-trace");
  const rows = trace.locator("tbody tr");
  // 最後の行（7行目の r ← fib(2)）の r は、6行目の r ← 0 と比べて変わったので印が付く
  const last = rows.last();
  await expect(last.locator("td").nth(1)).toHaveText("7");
  await expect(last.locator('td[data-changed="true"]')).toHaveCount(1);
  await expect(last.locator('td[data-changed="true"]')).toContainText("1");
  // fib の中の行では n は変わらない（別の呼出しの n どうしを比べて、印を付けていない）
  const fibRows = rows.filter({ has: page.getByTestId("trace-where").filter({ hasText: "fib" }) });
  expect(await fibRows.count()).toBeGreaterThan(0);
  await expect(fibRows.locator('td[data-changed="true"]')).toHaveCount(0);
});

test("トレース表：スマホ幅で横にスクロールしても、「行」の列が見えたまま", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await openPlayground(page);
  // 変数が多く、値も長いプログラム（表が必ず横に長くなるように、このテストのために書いたもの）
  await editor(page).fill(
    [
      '文字列型: nagaimoji ← "あいうえおかきくけこさしすせそ"',
      "整数型の配列: hairetsu ← {10, 20, 30, 40, 50, 60}",
      "整数型: kazu1 ← 1",
      "整数型: kazu2 ← 2",
      "整数型: kazu3 ← 3",
      "kazu1 ← kazu2 + kazu3",
    ].join("\n"),
  );
  await run(page, 1);
  const trace = page.getByTestId("playground-trace");
  // 表が枠より横に長いことを先に確かめる（長くなければ、このテストは意味がないため）
  expect(await trace.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0);
  // 表を画面の中に入れてから、表の枠の中で、いちばん右までスクロールする
  await trace.scrollIntoViewIfNeeded();
  await trace.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  // 右端の変数の列が見えている（スクロールできた）うえで、左に固定した「行」の列も見えている
  await expect(trace.getByRole("columnheader", { name: "kazu3" })).toBeInViewport();
  await expect(trace.getByRole("columnheader", { name: "行", exact: true })).toBeInViewport();
  // 「行」の見出しが、枠の左のほうに残っている（スクロールで左に流れて消えていない）
  const box = await trace.boundingBox();
  const lineHeader = await trace.getByRole("columnheader", { name: "行", exact: true }).boundingBox();
  expect(box && lineHeader && lineHeader.x >= box.x && lineHeader.x < box.x + 120).toBe(true);
});

/*
  ステップ実行（2026-11-21 に追加。TraceStepper.tsx）。
  1行ずつ進む・戻ると、プログラムの欄のその行に ▶ が付き、その時点の変数が見えることを確かめます。
  見本の「合計と平均を求める」は、実行した手順が 14 あり、1手順目は 2行目（tensu の宣言）、2手順目は 3行目（i, gokei の宣言）です。
*/

/** ステップ実行の枠 */
const stepper = (page: Page) => page.getByTestId("playground-stepper");
/** プログラムの欄の ▶ の付いた行番号 */
const stepMark = (page: Page) => page.locator("[data-highlight-line]");

test("ステップ実行：「1つ進む」で ▶ の行と「◯ / 全 N 手順」が変わり、「1つ戻る」で戻る", async ({ page }) => {
  await openPlayground(page);
  await page.getByLabel("見本のプログラム").selectOption("sum");
  // 実行する前は、ステップ実行の枠も ▶ も出ていない
  await expect(stepper(page)).toHaveCount(0);
  await expect(stepMark(page)).toHaveCount(0);
  await run(page, 1);

  const position = page.getByTestId("stepper-position");
  // 実行すると、最初の手順（2行目）から始まる。端なので「最初へ」「1つ戻る」は押せない
  await expect(position).toContainText("1 / 全 14 手順");
  await expect(stepMark(page)).toHaveText("▶2");
  await expect(stepper(page).getByRole("button", { name: "最初へ" })).toBeDisabled();
  await expect(stepper(page).getByRole("button", { name: "1つ戻る" })).toBeDisabled();

  await stepper(page).getByRole("button", { name: "1つ進む" }).click();
  await expect(position).toContainText("2 / 全 14 手順");
  await expect(stepMark(page)).toHaveText("▶3");

  await stepper(page).getByRole("button", { name: "1つ戻る" }).click();
  await expect(position).toContainText("1 / 全 14 手順");
  await expect(stepMark(page)).toHaveText("▶2");

  // 枠の中にフォーカスがあるときは、→ キーでも進める
  await stepper(page).getByRole("button", { name: "1つ進む" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(position).toContainText("2 / 全 14 手順");

  // 「最後へ」で最後の手順（9行目の heikin を出力する）。端なので「1つ進む」は押せず、フォーカスは「1つ戻る」に移る
  await stepper(page).getByRole("button", { name: "最後へ" }).click();
  await expect(position).toContainText("14 / 全 14 手順");
  await expect(stepMark(page)).toHaveText("▶9");
  await expect(stepper(page).getByRole("button", { name: "1つ進む" })).toBeDisabled();
  // その手順までの出力（合計と平均の2つ）も出る
  await expect(page.getByTestId("stepper-output").locator("li")).toHaveText(["311", "77.75"]);
});

test("ステップ実行：前の手順から値が変わった変数に「（変）」が付く", async ({ page }) => {
  await openPlayground(page);
  await page.getByLabel("見本のプログラム").selectOption("sum");
  await run(page, 1);
  const vars = page.getByTestId("stepper-vars");

  // 最初の手順は、比べる相手がないので、印は付かない
  await expect(vars).toContainText("tensu");
  await expect(vars.locator('[data-changed="true"]')).toHaveCount(0);

  // 2手順目（3行目 整数型: i, gokei ← 0）：新しく現れた i と gokei に印が付き、tensu には付かない
  await stepper(page).getByRole("button", { name: "1つ進む" }).click();
  const changed = vars.locator('[data-changed="true"]');
  await expect(changed).toHaveCount(2);
  await expect(changed.nth(0)).toContainText("i");
  await expect(changed.nth(1)).toContainText("gokei");
  await expect(vars.locator("dd").first()).not.toContainText("（変）");
  await expect(vars.locator("dd").nth(1)).toContainText("（変）");

  // 4手順目（5行目 gokei ← gokei + tensu[i]）：gokei だけが 72 に変わる
  await stepper(page).getByRole("button", { name: "1つ進む" }).click();
  await stepper(page).getByRole("button", { name: "1つ進む" }).click();
  await expect(changed).toHaveCount(1);
  await expect(changed).toContainText("72（変）");
  // 「どこ」も出る（主プログラムだけなので「主」）
  await expect(page.getByTestId("stepper-where")).toHaveText("どこ：主");
});

test("ステップ実行：トレース表の「順番」を押すと、その手順に移り、▶ がその行に付く", async ({ page }) => {
  await openPlayground(page);
  await page.getByLabel("見本のプログラム").selectOption("sum");
  await run(page, 1);

  // 5番目の手順は、for の行（4行目）の2回目
  const trace = page.getByTestId("playground-trace");
  await trace.getByRole("button", { name: "5番目の手順へ移る" }).click();
  await expect(page.getByTestId("stepper-position")).toContainText("5 / 全 14 手順");
  await expect(stepMark(page)).toHaveText("▶4");
  // 表の側でも、いま見ている行に印（aria-current と ▶）が付く
  const current = trace.locator('tr[aria-current="step"]');
  await expect(current).toHaveCount(1);
  await expect(current.locator("td").first()).toHaveText("▶5");
});

test("ステップ実行：プログラムを書き換えると、▶ とステップ実行の枠が消える", async ({ page }) => {
  await openPlayground(page);
  await page.getByLabel("見本のプログラム").selectOption("sum");
  await run(page, 1);
  await expect(stepMark(page)).toHaveCount(1);

  // 1行足すと行がずれるので、印を残さない
  await editor(page).fill(`// 1行足しました\n${await editor(page).inputValue()}`);
  await expect(stepMark(page)).toHaveCount(0);
  await expect(stepper(page)).toHaveCount(0);
  // 表の「順番」も押せなくなる（ちがう行に ▶ を付けないように）
  await expect(page.getByTestId("playground-trace").getByRole("button")).toHaveCount(0);

  // もう一度実行すると、また最初の手順から開く
  await run(page, 2);
  await expect(page.getByTestId("stepper-position")).toContainText("1 / 全 14 手順");
  await expect(stepMark(page)).toHaveText("▶3");
});

test("ステップ実行：スマホ幅で、操作のボタンが 44px 以上あり、ページが横にはみ出さない", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPlayground(page);
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  for (const sample of ["sum", "bubble"]) {
    await page.getByLabel("見本のプログラム").selectOption(sample);
    // 見本を選ぶと前の結果は消え、回数も1回目から数え直す（PlaygroundScreen.tsx の chooseSample）
    await run(page, 1);
    await expect(stepper(page)).toBeVisible();
    for (const name of ["最初へ", "1つ戻る", "1つ進む", "最後へ"]) {
      const box = await stepper(page).getByRole("button", { name }).boundingBox();
      expect(box, name).not.toBeNull();
      expect(box!.height, `${name} の高さ`).toBeGreaterThanOrEqual(44);
      expect(box!.width, `${name} の幅`).toBeGreaterThanOrEqual(44);
    }
    // 途中の手順・最後の手順（出力も出る）のどちらでも、横にはみ出さない
    await stepper(page).getByRole("button", { name: "1つ進む" }).click();
    expect(await overflow()).toBe(0);
    await stepper(page).getByRole("button", { name: "最後へ" }).click();
    expect(await overflow()).toBe(0);
  }
});

test("sitemap.xml とフッターに、このページへの入口がある", async ({ page, request }) => {
  const xml = await (await request.get("/fe/sitemap.xml")).text();
  expect(xml).toContain("/playground</loc>");

  await page.goto("/fe");
  await page.getByRole("contentinfo").getByRole("link", { name: "擬似言語を動かす" }).click();
  await expect(page).toHaveURL("/fe/playground");
});

/* ================================================================
   「Python から訳す」のタブ
   ================================================================ */

/** 「Python から訳す」のタブを開いて、その中身（tabpanel）を返す */
async function openPythonTab(page: Page) {
  await openPlayground(page);
  await page.getByRole("tab", { name: "Python から訳す" }).click();
  const panel = page.getByRole("tabpanel", { name: "Python から訳す" });
  await expect(panel).toBeVisible();
  return panel;
}

/**
 * 「擬似言語に訳す」を押して、その回の結果が出るまで待つ（考え方は run と同じ）。
 *
 * @param n 何回目に訳すか（画面の「◯回目の翻訳」の表示で、結果が出たことを確かめる）
 */
async function translate(page: Page, n: number) {
  const status = page.getByTestId("py-status");
  await expect(async () => {
    if (!(await status.textContent())?.startsWith(`${n}回目の翻訳`)) {
      await page.getByRole("button", { name: "擬似言語に訳す" }).click();
    }
    await expect(status).toContainText(`${n}回目の翻訳`, { timeout: 1000 });
  }).toPass();
}

test("Python から訳す：見本の Python を訳すと擬似言語が出て、ほかの見本も続けて訳せる", async ({ page }) => {
  const panel = await openPythonTab(page);
  await panel.getByLabel("見本の Python").selectOption("py-steps");
  await expect(panel.getByLabel("Python のプログラム")).toHaveValue(/hosu/);
  await translate(page, 1);

  await expect(page.getByTestId("py-status")).toContainText("訳せました");
  const pseudo = page.getByTestId("py-pseudo");
  await expect(pseudo).toHaveValue(/hosu/);
  await expect(pseudo).toHaveValue(/を出力する/);
  // 擬似言語の行の左に、もとの Python の行番号が出る
  await expect(page.getByTestId("py-line-map")).toContainText("←Py");

  // 擬似言語の行にカーソルを置くと、対応する Python の行に印（▶）が付く
  // 先頭の数行は、訳すときに補った変数の宣言なので、↓ キーで、Python から訳した行まで下りる
  await pseudo.focus();
  const pointed = page.getByTestId("py-pointed");
  for (let i = 0; i < 20 && !/Python の \d+ 行目から訳しました/.test((await pointed.textContent()) ?? ""); i++) {
    await page.keyboard.press("ArrowDown");
  }
  await expect(pointed).toContainText(/Python の \d+ 行目から訳しました/);
  await expect(panel.locator("[data-highlight-line]")).toHaveCount(1);
  await expect(panel.locator("[data-highlight-line]")).toContainText("▶");

  // マウスを最後の行（Python の最後の print から訳した行）に乗せても、対応する Python の行に印が付く
  const lastLine = (await pseudo.inputValue()).split("\n").length;
  await pseudo.hover({ position: { x: 30, y: 8 + 24 * (lastLine - 1) + 12 } }); // 上の余白 8px ＋ 1行 24px
  await expect(pointed).toContainText(`擬似言語の ${lastLine} 行目は、Python の 10 行目から訳しました`);
  await expect(panel.locator("[data-highlight-line='10']")).toContainText("▶10");

  // ほかの見本に替えて、もう一度訳せる
  await panel.getByLabel("見本の Python").selectOption("py-prime");
  await translate(page, 2);
  await expect(page.getByTestId("py-status")).toContainText("訳せました");
});

test("Python から訳す：「実行欄に入れる」で実行の欄に入り、実行すると出力が出る", async ({ page }) => {
  const panel = await openPythonTab(page);
  await panel.getByLabel("見本の Python").selectOption("py-steps");
  await translate(page, 1);
  const pseudo = await page.getByTestId("py-pseudo").inputValue();

  await panel.getByRole("button", { name: "この擬似言語を実行欄に入れる" }).click();
  // 実行のタブに切り替わり、訳した擬似言語が欄に入って、欄にフォーカスが移る
  await expect(page.getByRole("tab", { name: "擬似言語を書いて実行" })).toHaveAttribute("aria-selected", "true");
  await expect(editor(page)).toHaveValue(pseudo);
  await expect(editor(page)).toBeFocused();

  await run(page, 1);
  // 合計 35900 と、いちばん多い日の 9800
  await expect(page.getByTestId("playground-output").getByRole("listitem")).toHaveText(["35900", "9800"]);
});

test("Python から訳す：訳せない書き方（import）は、行番号つきのエラーになり、その行に印が付く", async ({ page }) => {
  const panel = await openPythonTab(page);
  await panel.getByLabel("Python のプログラム").fill(["x = 3", "import math", "print(x)"].join("\n"));
  await translate(page, 1);

  const errors = page.getByTestId("py-errors");
  await expect(errors).toContainText("訳せない書き方がありました");
  await expect(errors).toContainText("2行目：");
  // Python の欄の 2 行目に、印（×）が付く（色だけでなく記号でも）
  await expect(panel.locator("[data-error-line]")).toHaveCount(1);
  await expect(panel.locator("[data-error-line='2']")).toContainText("×");
  await expect(page.getByTestId("py-pseudo")).toHaveCount(0);

  // Python を書き換えると、行の印は消える
  await panel.getByLabel("Python のプログラム").fill("x = 3\nprint(x)");
  await expect(panel.locator("[data-error-line]")).toHaveCount(0);
});

test("Python から訳す：書いた Python は、開き直しても残っている", async ({ page }) => {
  const panel = await openPythonTab(page);
  await panel.getByLabel("Python のプログラム").fill("print(1)");
  await page.reload();
  // 開き直したあと、操作できるようになる（ハイドレーションが終わる）まで待ってから、タブを押す
  await expect(runButton(page)).toBeEnabled();
  await page.getByRole("tab", { name: "Python から訳す" }).click();
  await expect(page.getByLabel("Python のプログラム")).toHaveValue("print(1)");
});

test("Python から訳す：タブは ← → キーで切り替えられ、Tab キーで字下げ（半角スペース4つ）が入る", async ({ page }) => {
  await openPlayground(page);
  await page.getByRole("tab", { name: "擬似言語を書いて実行" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Python から訳す" })).toBeFocused();
  await expect(page.getByRole("tab", { name: "Python から訳す" })).toHaveAttribute("aria-selected", "true");

  const py = page.getByLabel("Python のプログラム");
  await py.fill("");
  await py.focus();
  await page.keyboard.press("Tab");
  await expect(py).toHaveValue("    ");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await expect(py).not.toBeFocused();
});

test("Python から訳す：アクセシビリティの重大な問題がなく、スマホ幅で横にはみ出さない", async ({ page }) => {
  const seriousIssues = async () => {
    const results = await new AxeBuilder({ page }).analyze();
    return results.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id}（${v.impact}・${v.nodes.length}件）：${v.help}`);
  };
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  await page.setViewportSize({ width: 375, height: 800 });
  const panel = await openPythonTab(page);
  await page.getByText("訳せる Python・訳せない Python を見る").click();
  expect(await seriousIssues()).toEqual([]);
  expect(await overflow()).toBe(0);

  // 訳したあと（擬似言語・補ったこと・行の対応が出た状態）
  await panel.getByLabel("見本の Python").selectOption("py-prime");
  await translate(page, 1);
  await expect(page.getByTestId("py-pseudo")).toBeVisible();
  await page.getByTestId("py-pseudo").focus();
  expect(await seriousIssues()).toEqual([]);
  expect(await overflow()).toBe(0);

  // 訳せなかったとき
  await panel.getByLabel("Python のプログラム").fill("import math\nprint(math.pi)");
  await translate(page, 2);
  await expect(page.getByTestId("py-errors")).toBeVisible();
  expect(await seriousIssues()).toEqual([]);
  expect(await overflow()).toBe(0);
});

test("トップページと問題ページから、擬似言語を動かすページへ行ける（SEO：サイトの中のリンク）", async ({ page }) => {
  await page.goto("/fe");
  await page.getByRole("link", { name: "擬似言語を動かす", exact: true }).first().click();
  await expect(page).toHaveURL("/fe/playground");
});

test("擬似言語を動かすページに、構造化データ（WebApplication・無料）が1つ入っている", async ({ page }) => {
  await page.goto("/fe/playground");
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const apps = blocks.map((t) => JSON.parse(t)).filter((d) => d["@type"] === "WebApplication");
  expect(apps).toHaveLength(1);
  expect(apps[0].isAccessibleForFree).toBe(true);
  expect(apps[0].offers.price).toBe("0");
});

test("ヘッダーの「擬似言語を動かす」で、擬似言語を動かすページが開く", async ({ page }) => {
  await page.goto("/fe");
  const nav = page.getByRole("navigation", { name: "出題モード" });
  await nav.getByRole("link", { name: "擬似言語を動かす" }).click();
  await expect(page).toHaveURL("/fe/playground");
  await expect(page.getByRole("tab", { name: "擬似言語を書いて実行" })).toHaveAttribute("aria-selected", "true");
  // 今いるページとして、ヘッダーのリンクに印（aria-current）が付く
  await expect(nav.getByRole("link", { name: "擬似言語を動かす" })).toHaveAttribute("aria-current", "page");
});

test("URL に ?tab=python を付けると、はじめから「Python から訳す」のタブが開く", async ({ page }) => {
  await page.goto("/fe/playground?tab=python");
  await expect(page.getByRole("tab", { name: "Python から訳す" })).toHaveAttribute("aria-selected", "true");
});

test("ヘッダー：リンク4つが1行に並び、横にはみ出さない。PC 幅ではボタンもロゴと同じ行（スマホ幅はメニューの中）", async ({ page }) => {
  /** ヘッダーのリンクが何行に並んでいるか、ボタンがロゴと同じ行か、横にはみ出した幅 */
  const measure = () =>
    page.evaluate(() => {
      const links = [...document.querySelectorAll('nav[aria-label="出題モード"] a')];
      const rows = new Set(links.map((a) => Math.round(a.getBoundingClientRect().top))).size;
      const logo = document.querySelector("header a[href='/fe/']")!.getBoundingClientRect();
      const right = document.querySelector("header .ml-auto")!.getBoundingClientRect();
      const sameRow = Math.abs(right.top + right.height / 2 - (logo.top + logo.height / 2)) < 12;
      return { rows, sameRow, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });

  /*
    スマホ幅（375px）は、2026-11-29 のスマホのデザインから、リンクの行を出さず「メニュー」ボタンの中に並べる
    （MobileMenu.tsx。メニューの開け閉めは mobile-menu.spec.ts で確かめる）。ここでは、リンクの行が出ていないことと、
    はみ出さないことだけを確かめる。
  */
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/fe");
  await expect(page.getByRole("banner").getByRole("button", { name: "メニュー" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "出題モード" })).toBeHidden();
  expect((await measure()).overflow, "375px のはみ出し").toBe(0);

  /*
    1024px 未満（タブレットの 768px も）は、スマホと同じタブバーとメニューの見た目（mob:hidden。2026-12 の変更）。
    リンクの行は出ず、はみ出さないことだけを確かめる（2026-12-13 に今の画面に合わせた）。
  */
  await page.setViewportSize({ width: 768, height: 800 });
  await page.goto("/fe");
  await expect(page.getByRole("navigation", { name: "出題モード" })).toBeHidden();
  expect((await measure()).overflow, "768px のはみ出し").toBe(0);

  // PC 幅では、リンクが1行に並び、ボタン（ログイン・マイページなど）もロゴと同じ1行に並ぶ（2026-11-15 の修正）
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/fe");
  await expect(page.getByRole("navigation", { name: "出題モード" })).toBeVisible();
  const m = await measure();
  expect(m.rows, "1280px のリンクの行数").toBe(1);
  expect(m.overflow, "1280px のはみ出し").toBe(0);
  expect(m.sameRow, "1280px でボタンがロゴと同じ行").toBe(true);
});

test("Python に訳す：擬似言語を Python に訳すと、行番号の対応つきで出る。書き換えると「古い訳」と知らせ、文法の誤りはエラーになる（2026-12-13）", async ({
  page,
}) => {
  await openPlayground(page);
  const panel = page.getByTestId("pseudo-to-python");
  await expect(panel.getByRole("heading", { name: "Python に訳す" })).toBeVisible();

  await editor(page).fill(["整数型: x", "x ← 3", "x を出力する"].join("\n"));
  await panel.getByRole("button", { name: "Python に訳す" }).click();
  const code = page.getByTestId("pseudo-to-python-code");
  // 宣言の行（1行目）は Python では書かないので、x = 3 は擬似言語の 2 行目、print(x) は 3 行目から訳したもの
  await expect(code).toContainText("x = 3");
  await expect(code).toContainText("print(x)");
  await expect(code).toContainText("←擬 2");
  await expect(code).toContainText("←擬 3");
  await expect(panel).toContainText("訳すときに補ったこと");

  // 訳したあとにプログラムを書き換えると、「古い訳」だと知らせる
  await editor(page).fill(["整数型: x", "x ← 4", "x を出力する"].join("\n"));
  await expect(panel).toContainText("訳したあとに、プログラムか設定が変わりました");
  // 押し直すと、知らせが消えて新しい訳になる
  await panel.getByRole("button", { name: "Python に訳す" }).click();
  await expect(panel).not.toContainText("訳したあとに、プログラムか設定が変わりました");
  await expect(code).toContainText("x = 4");

  // 文法の誤りは、行番号つきのエラーになり、Python は出ない
  await editor(page).fill(["整数型: x", "x ← "].join("\n"));
  await panel.getByRole("button", { name: "Python に訳す" }).click();
  await expect(page.getByTestId("pseudo-to-python-error")).toContainText("2行目：");
  await expect(code).toHaveCount(0);
});
