/*
  1問ずつのモード（/single）と、記録のページの「1問ずつの記録」の通し確認（2026-11-30 開発者の依頼）。
    1. はじめの画面で「開始する」を押すまで、問題を読み込まない
    2. 解答する前に受け取ったデータに、正解・解説が入っていない（解答のあとに、その1問の分だけ届く）
    3. 3問解く（1問めは正解、あとは各空欄の最初の丸）→ 記録のページに、解いた数・正解の数・「◯問中 ◯問を解いた」・間違えた問題が出る
    4. 「間違えた問題を解き直す」で /single?order=wrong が開き、「間違えた問題だけ」が選ばれた状態になる
    5. スマホ幅（375px）で、1問ずつの画面と記録のページが横にはみ出さない
    6. 分野をチェックの枠で選ぶ（2026-12-01）：何も選ばないと開始できない（理由の文が出る）、?area=3（今までの形）・?area=1,3（複数）で開ける、
       結果の画面の「出題範囲：…」に選んだ分野が出る
    7. 答えたあとの解説が「分類」「正解」「解説」の見出しで区切られている（2026-12-01）
    8. 未解答の問題の順番（2026-12-06）：おすすめ順・未解答だけのときだけ選択が出る、?shuffle=1 で選んでおける（知らない値は順番どおり）、
       ランダムで開始すると、未解答の問題がでたらめな順に出る（乱数を決まった値に差し替えて確かめる）
  記録は、このテストのブラウザの localStorage にだけ残ります（テストごとに新しいブラウザなので、前のテストの記録は残らない）。
*/
import fs from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

const QDIR = path.join(process.cwd(), "content", "questions");
/** 解答群の記号（packages/joho1-core/src/types.ts の CHOICE_LABELS と同じ） */
const CHOICE_LABELS = ["⓪", "①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "ⓐ", "ⓑ"];

/** 出してよい問題（reviewed・published）の数（content/ から数える。問題を足しても、このテストを直さなくてよいように） */
const TOTAL = fs
  .readdirSync(path.join(QDIR, "body"))
  .filter((f) => /^j1-\d{4}\.json$/.test(f))
  .filter((f) => ["reviewed", "published"].includes((JSON.parse(fs.readFileSync(path.join(QDIR, "body", f), "utf8")) as { status: string }).status))
  .length;

/**
 * 今の問題を、key のファイルの正解どおりにマークする。
 *
 * @param page ページ
 * @param id 問題の ID
 */
async function markCorrect(page: Page, id: string) {
  const body = JSON.parse(fs.readFileSync(path.join(QDIR, "body", `${id}.json`), "utf8")) as { blanks: { id: string; type: string }[] };
  const key = JSON.parse(fs.readFileSync(path.join(QDIR, "key", `${id}.json`), "utf8")) as { items: { blanks: string[]; answer: string[] }[] };
  const typeOf = new Map(body.blanks.map((b) => [b.id, b.type]));
  for (const item of key.items) {
    for (const [n, b] of item.blanks.entries()) {
      const v = item.answer[n];
      const label = typeOf.get(b) === "digit" ? v : CHOICE_LABELS[Number(v)];
      await page.getByRole("button", { name: `${b} に ${label} をマーク`, exact: true }).click();
    }
  }
}

/** 今の問題の、すべての空欄の最初の丸（⓪ か 0）をマークする */
async function markAllFirst(page: Page) {
  const rows = page.getByTestId("answer-sheet").locator('[data-testid^="sheet-row-"]');
  const n = await rows.count();
  for (let i = 0; i < n; i++) await rows.nth(i).getByRole("button").first().click();
}

/** 「解答する」を押して、正解だったか（◯）を返す */
async function submit(page: Page): Promise<boolean> {
  await page.getByRole("button", { name: "解答する" }).click();
  const result = page.getByTestId("single-result");
  await expect(result).toBeVisible();
  const expl = page.getByTestId("single-explanation");
  await expect(expl).toBeVisible();
  // 7. 「分類」「正解」「解説」の見出しで区切られ、解説は色の付いた枠の中にある
  for (const name of ["分類", "正解", "解説"]) await expect(expl.getByRole("heading", { level: 3, name, exact: true })).toBeVisible();
  await expect(expl.getByTestId("part-answer")).toContainText(/あなたの答え：(◯ 正解|× 不正解)/);
  await expect(expl.getByTestId("explanation-box").getByTestId("explanation")).toBeVisible();
  return (await result.textContent())!.includes("◯ 正解");
}

test("1問ずつ：解答の前に正解は届かず、3問解くと記録のページに数と間違えた問題が出て、解き直しの出し方が選ばれる", async ({ page }) => {
  const posts: string[] = [];
  page.on("response", async (r) => {
    if (r.request().method() === "POST") posts.push(await r.text().catch(() => ""));
  });

  await page.goto("/joho1/single");
  // 1. 開いただけでは読み込まない
  await expect(page.getByTestId("single-setup")).toBeVisible();
  await expect(page.getByTestId("single-setup-counts")).toContainText(`この範囲の問題 ${TOTAL}問`);
  expect(posts).toHaveLength(0);
  await expect(page.getByRole("radio", { name: /おすすめ順/ })).toBeChecked();
  // サーバーアクション（POST）の応答を待てるようにしてから押す（応答の中身を、あとで確かめるため）
  const loadResponse = page.waitForResponse((r) => r.request().method() === "POST");
  await page.getByRole("button", { name: "開始する" }).click();

  // 2. 受け取った問題文に、正解・解説が入っていない
  const card = page.getByTestId("question");
  await expect(card).toBeVisible();
  const loadedText = await (await loadResponse).text();
  expect(loadedText).toContain('"blanks"'); // 問題文の応答を本当に受け取っている
  const before = (await page.content()) + loadedText;
  expect(before).not.toContain('"answer"');
  expect(before).not.toContain('"expl"');
  expect(before).not.toContain('"blankNotes"');
  await expect(page.getByTestId("single-explanation")).toHaveCount(0);

  // 3. 1問めは正解どおり、2・3問めは最初の丸でマークして解答する
  const results: boolean[] = [];
  for (let i = 0; i < 3; i++) {
    const id = (await card.getAttribute("data-qid"))!;
    if (i === 0) await markCorrect(page, id);
    else await markAllFirst(page);
    results.push(await submit(page));
    if (i < 2) {
      await page.getByTestId("single-result").getByRole("button", { name: "次の問題へ" }).click();
      await expect(page.getByTestId("single-result")).toHaveCount(0);
    }
  }
  expect(results[0]).toBe(true);
  const correct = results.filter(Boolean).length;
  const wrong = 3 - correct;
  expect(wrong, "2・3問めのどちらかは不正解のはず（最初の丸ばかり）").toBeGreaterThan(0);
  await expect(page.getByTestId("single-counts")).toContainText(`この回で解いた数 3問・正解 ${correct}問`);

  // 終了すると、この回の結果
  await page.getByRole("button", { name: "終了する" }).click();
  await expect(page.getByTestId("single-summary-stats")).toContainText("3問");
  await expect(page.getByTestId("single-log").getByRole("listitem")).toHaveCount(3);

  // 記録のページ
  await page.getByRole("link", { name: "記録を見る" }).click();
  await expect(page).toHaveURL(/\/record$/);
  await expect(page.getByTestId("single-record-stats")).toContainText("3問");
  await expect(page.getByTestId("single-record-stats")).toContainText(`${correct}問`);
  await expect(page.getByTestId("single-record-coverage")).toHaveText(`出してよい問題 ${TOTAL}問中 3問を解きました。`);
  await expect(page.getByTestId("single-record-wrong").getByRole("listitem")).toHaveCount(wrong);

  // 4. 間違えた問題を解き直す → 出し方が選ばれた状態
  await page.getByRole("link", { name: "間違えた問題を解き直す" }).click();
  await expect(page).toHaveURL(/\/single\?order=wrong$/);
  await expect(page.getByRole("radio", { name: /間違えた問題だけ/ })).toBeChecked();
  await expect(page.getByTestId("single-setup-counts")).toContainText(`前に間違えた ${wrong}問`);
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page.getByTestId("single-counts")).toContainText(`1 / ${wrong}問め`);
});

test("分野をチェックの枠で選ぶ：何も選ばないと開始できず、?area=3・?area=1,3 で開け、結果に選んだ分野が出る", async ({ page }) => {
  const box = (n: number) => page.getByRole("group", { name: "出題範囲（分野）" }).getByRole("checkbox", { name: new RegExp(`分野\\(${n}\\)`) });
  const start = page.getByRole("button", { name: "開始する" });

  // ?area= がなければ、すべての分野を選んだ状態。各分野の問題の数も出る
  await page.goto("/joho1/single");
  for (const n of [1, 2, 3, 4]) await expect(box(n)).toBeChecked();
  await expect(page.locator('[data-check-tiles="single-areas"]')).toContainText(/分野\(1\) 情報社会の問題解決\d+問/);

  // 「すべて外す」→ 開始できず、理由の文が出る
  await page.getByRole("button", { name: "すべて外す" }).click();
  await expect(start).toBeDisabled();
  await expect(page.getByTestId("single-start-note")).toHaveText("分野を1つ以上選ぶと、開始できます。");
  await expect(page.getByTestId("single-setup-counts")).toContainText("この範囲の問題 0問");
  await box(2).check();
  await expect(start).toBeEnabled();
  await expect(page.getByTestId("single-start-note")).toHaveCount(0);

  // 今までの形（?area=3）：その分野だけ
  await page.goto("/joho1/single?area=3");
  await expect(box(3)).toBeChecked();
  for (const n of [1, 2, 4]) await expect(box(n)).not.toBeChecked();

  // 複数（?area=1,3）：2つの分野。開始して終了すると、結果に2つの分野が出る
  await page.goto("/joho1/single?area=1,3");
  for (const n of [1, 3]) await expect(box(n)).toBeChecked();
  for (const n of [2, 4]) await expect(box(n)).not.toBeChecked();
  await start.click();
  await expect(page.getByTestId("single-bar")).toContainText("2つの分野（分野(1) 情報社会の問題解決、分野(3) コンピュータとプログラミング）");
  await page.getByRole("button", { name: "終了する" }).click();
  await expect(page.getByTestId("single-summary")).toContainText("出題範囲：2つの分野（分野(1)");
});

test("未解答の問題の順番：おすすめ順・未解答だけのときだけ選べ、?shuffle=1 で選んでおけて、ランダムで開始できる", async ({ page }) => {
  const choice = page.getByTestId("single-shuffle");
  const inOrder = choice.getByRole("radio", { name: "順番どおり", exact: true });
  const random = choice.getByRole("radio", { name: "ランダム", exact: true });
  // 出し方のラジオボタン（「ランダム」は未解答の順番の選択にもあるので、名前ではなく値で探す）
  const order = (id: string) => page.locator(`input[name="single-order"][value="${id}"]`);

  // 既定：おすすめ順で、選択が出て「順番どおり」
  await page.goto("/joho1/single");
  await expect(order("recommended")).toBeChecked();
  await expect(choice).toBeVisible();
  await expect(inOrder).toBeChecked();
  // ランダム・間違えただけでは出さない。未解答だけでは出す
  await order("random").check();
  await expect(choice).toHaveCount(0);
  await order("wrong").check();
  await expect(choice).toHaveCount(0);
  await order("unanswered").check();
  await expect(choice).toBeVisible();

  // 順番どおりで始めたときの1問め（記録がないので、ID のいちばん小さい問題）
  await page.getByRole("button", { name: "開始する" }).click();
  const card = page.getByTestId("question");
  await expect(card).toBeVisible();
  const firstInOrder = await card.getAttribute("data-qid");
  await page.getByRole("button", { name: "終了する" }).click();

  // URL の ?shuffle=1 でランダムを選んでおける
  await page.goto("/joho1/single?order=unanswered&shuffle=1");
  await expect(order("unanswered")).toBeChecked();
  await expect(random).toBeChecked();
  // 選び直せる（画面が操作できる状態になったことも、ここで確かめる）
  await inOrder.check();
  await expect(inOrder).toBeChecked();
  await random.check();
  await expect(random).toBeChecked();
  /*
    乱数（Math.random）を、いつも 0 を返す関数に差し替えて、並びを決まったものにする
    （フィッシャー–イェーツは、乱数が 0 なら ID の2番めの問題が先頭に来る）。
    ページの読み込みの前に差し替えると、画面の準備（React が使う乱数）まで変わって動かなくなるので、開始の直前に差し替える
  */
  await page.evaluate(() => {
    Math.random = () => 0;
  });
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(card).toBeVisible();
  await expect(page.getByTestId("single-bar")).toContainText("未解答の問題だけ・未解答の問題はランダム");
  expect(await card.getAttribute("data-qid")).not.toBe(firstInOrder);

  // 知らない値は「順番どおり」。選べない出し方（間違えただけ）なら、?shuffle=1 でも選択は出ない
  await page.goto("/joho1/single?order=unanswered&shuffle=yes");
  await expect(inOrder).toBeChecked();
  await page.goto("/joho1/single?order=wrong&shuffle=1");
  await expect(choice).toHaveCount(0);
});

test("記録がなければ、記録のページに案内と1問ずつへのリンクが出る", async ({ page }) => {
  await page.goto("/joho1/record");
  await expect(page.getByTestId("single-record-empty").getByRole("link", { name: "1問ずつ解く" })).toHaveAttribute("href", "/joho1/single");
  await page.goto("/joho1/single?order=unanswered");
  await expect(page.getByRole("radio", { name: /未解答の問題だけ/ })).toBeChecked();
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("1問ずつの画面と記録のページが横にはみ出さない", async ({ page }) => {
    const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    await page.goto("/joho1/single");
    expect(await noOverflow()).toBe(true);
    await page.getByRole("button", { name: "開始する" }).click();
    await expect(page.getByTestId("question")).toBeVisible();
    await markAllFirst(page);
    await submit(page);
    expect(await noOverflow()).toBe(true);
    await page.getByRole("button", { name: "終了する" }).click();
    expect(await noOverflow()).toBe(true);
    await page.goto("/joho1/record");
    await expect(page.getByTestId("single-record-stats")).toBeVisible();
    expect(await noOverflow()).toBe(true);
  });
});
