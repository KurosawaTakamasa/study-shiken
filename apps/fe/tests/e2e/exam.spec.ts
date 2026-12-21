/*
  ================================================================
  CBT 演習（M1）の通し確認（ゲスト。M2 からはバックエンド〈今は手元の API の cf dev〉が必要。M3 から練習 第1回で確かめる）
  ================================================================
  docs/spec/08-roadmap.md の M1 の完了条件を、本物のブラウザで確かめます。
    1. セットを選ぶ→時間を選んで開始→解答→チェック→終了確認→結果と解説
    2. 時間切れで自動提出される（終了時刻を書き換えて、時間を短くして確かめる）
    3. 閉じて開き直すと、解答と残り時間（閉じていた間も減る）が戻る
    4. 提出前のページの HTML と通信に、正解・解説が含まれていない
    5. スマホ幅（375px）で操作できる
    6. 本番の CBT に合わせた操作（M5）：解答の取り消し・白黒反転・解答の欄の幅
    7. 以前は有料だったセット（模擬試験 第2回）も、ゲストのまま開始できる（2026-11-16 にすべて無料にしたため）
    8. 結果画面の「次にやること」と、解説の開け閉め（2026-11-26 の使いやすさの改善）
       正解した問題の解説は閉じていて、不正解の問題は開いている。次の回へのリンクがある
*/
import fs from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

/** テストに使うセット（練習 第1回。5問と短いので、通し確認が早く終わる） */
const SET_ID = "practice-01";
const SESSION_KEY = "kamokub:exam-session";

/** セットの問題IDの一覧を、セットのファイル（content/sets/sets.json）から読む */
function questionIdsOf(setId: string): string[] {
  const file = JSON.parse(fs.readFileSync(path.join("content", "sets", "sets.json"), "utf8"));
  return file.sets.find((s: { id: string }) => s.id === setId).questionIds;
}

/** 問題の正解の記号（ア・イ…）を、正解・解説のファイルから読む（テストのために正解を選ぶときに使う） */
function answerOf(questionId: string): string {
  const key = JSON.parse(fs.readFileSync(path.join("content", "questions", "key", `${questionId}.json`), "utf8"));
  return key.answer;
}

/** 問題の「出題のねらい」（正解・解説のファイルにだけある文）を読む */
function aimOf(questionId: string): string {
  const key = JSON.parse(fs.readFileSync(path.join("content", "questions", "key", `${questionId}.json`), "utf8"));
  return key.aim;
}

/**
 * 開始画面から、25分で開始して、解答画面が出るまで待つ。
 * 練習の標準は「制限なし」なので、残り時間や時間切れを確かめるために、時間を選んで始める。
 */
async function startExam(page: Page) {
  await page.goto(`/fe/sets/${SET_ID}`);
  await page.getByLabel("試験時間").selectOption({ label: "25分" });
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page).toHaveURL(/\/exam\//);
  await expect(page.getByTestId("timer")).toBeVisible();
}

/** 解答ボタン（ア・イ…）を押す。押したあと「押された状態」になるまで待つ */
async function choose(page: Page, choice: string) {
  const button = page.getByRole("button", { name: choice, exact: true });
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
}

test.beforeEach(async ({ page }) => {
  // 確認ダイアログ（window.confirm やページ離脱の確認）は、自動で「OK」にする
  page.on("dialog", (d) => d.accept());
});

test("セットを選んで開始し、解答・チェック・終了確認のあと、結果と解説が出る", async ({ page }) => {
  await page.goto("/fe/practice");
  await page.locator(`[data-set-id="${SET_ID}"]`).click();
  await expect(page.getByRole("heading", { name: "練習 第1回" })).toBeVisible();

  // 試験時間を選んで開始
  await page.getByLabel("試験時間").selectOption({ label: "15分" });
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page.getByTestId("timer")).toContainText("残り時間 1"); // 15分 → 「14:59」など

  // 問1：アを選ぶ。問2：見直しチェックを付ける（解答しない）
  await choose(page, "ア");
  await page.getByRole("button", { name: "次へ →" }).click();
  await page.getByRole("button", { name: /見直しチェックを付ける/ }).click();
  await expect(page.getByTestId("nav-2")).toHaveAccessibleName(/見直しチェックあり/);
  await expect(page.getByTestId("nav-1")).toHaveAccessibleName(/解答済み（ア）/);

  // 解答終了 → 確認に未解答と見直しチェックの番号が出る
  await page.getByRole("button", { name: "解答終了" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("未解答：問2、問3、問4、問5");
  await expect(dialog).toContainText("見直しチェック：問2");
  await dialog.getByRole("button", { name: "提出する" }).click();

  // 結果画面
  await expect(page).toHaveURL(/\/result\/guest/);
  await expect(page.getByTestId("score")).toContainText("/ 5問 正解");
  await expect(page.getByTestId("expl-1")).toContainText("出題のねらい");
  await expect(page.getByTestId("expl-2")).toContainText("あなたの解答：未解答");

  // 「問題文を見る」で、問題文が並んで出る
  await page.getByTestId("expl-1").getByRole("button", { name: "問題文を見る" }).click();
  await expect(page.getByTestId("expl-1").getByRole("button", { name: "問題文を閉じる" })).toBeVisible();

  // 「不正解だけ」にすると、未解答の問2は残る
  await page.getByLabel("不正解の問題だけ表示する").check();
  await expect(page.getByTestId("expl-2")).toBeVisible();

  // 開始画面に、前回の結果が出る（「次にやること」の欄の「もう一度解く」から戻る）
  await page.getByTestId("next-steps").getByRole("link", { name: "もう一度解く" }).click();
  await expect(page.getByTestId("last-result")).toContainText("/5問 正解");
});

test("結果画面：次にやることが得点の下にあり、正解した問題の解説は閉じ、不正解の問題の解説は開いている", async ({ page }) => {
  const ids = questionIdsOf(SET_ID);
  await page.goto(`/fe/sets/${SET_ID}`);
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page).toHaveURL(/\/exam\//);

  // 問1だけ正解を選び、残りは解答しないで提出する
  await choose(page, answerOf(ids[0]));
  await page.getByRole("button", { name: "解答終了" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "提出する" }).click();
  await expect(page).toHaveURL(/\/result\/guest/);

  // 次にやること：間違えた4問の解説へのボタンと、次の回（練習 第2回）へのリンク
  const steps = page.getByTestId("next-steps");
  await expect(steps.getByRole("button", { name: `間違えた${ids.length - 1}問の解説を見る` })).toBeVisible();
  await expect(steps.getByTestId("next-set-link")).toHaveAttribute("href", "/fe/sets/practice-02");
  await expect(steps.getByTestId("next-set-link")).toContainText("練習 第2回");

  // 正解した問1の解説は閉じていて、押すと開く。不正解の問2は最初から開いている
  const q1 = page.getByTestId("expl-1");
  await expect(q1.getByText(aimOf(ids[0]))).toBeHidden();
  await q1.getByRole("button", { name: "解説を見る" }).click();
  await expect(q1.getByText(aimOf(ids[0]))).toBeVisible();
  await expect(page.getByTestId("expl-2").getByText(aimOf(ids[1]))).toBeVisible();

  // 「間違えた問題の解説を見る」を押すと、不正解の問題だけになる
  await steps.getByRole("button", { name: /間違えた.*問の解説を見る/ }).click();
  await expect(page.getByLabel("不正解の問題だけ表示する")).toBeChecked();
  await expect(q1).toHaveCount(0);

  // 正誤一覧で正解の問1を押すと、絞り込みが外れて、問1の解説が開いた状態で出る
  await page.getByRole("link", { name: "問1、正解" }).click();
  await expect(q1.getByText(aimOf(ids[0]))).toBeVisible();
});

/*
  2026-11-16 に有料プランをやめ、すべてのセットを無料にしました。
  以前は有料だった模擬試験 第2回（mock-02）も、ゲストのまま開始できることを確かめます
  （以前はゲストには「ログインが必要です」の案内が出て、開始できなかった）。
  ゲストが解けるのは、模擬試験の第1〜3回と練習の第1〜5回です（shared/guest-access.ts）。
*/
test("以前は有料だった模擬試験 第2回も、ゲストのまま開始できる", async ({ page }) => {
  await page.goto("/fe/sets/mock-02");
  await expect(page.getByRole("heading", { name: "模擬試験 第2回" })).toBeVisible();
  await page.getByRole("button", { name: "開始する" }).click();
  await expect(page).toHaveURL(/\/exam\//);
  await expect(page.getByTestId("timer")).toBeVisible();
  await expect(page.getByText("問1 / 20")).toBeVisible();
});

/*
  模擬試験の第4回・練習の第6回からは、ゲストには「ログインすると解けます」の案内が出て、開始のボタンは出ない。
  （サーバーでも断ることは、結合テスト tests/integration/authz.test.ts で確かめている）
*/
for (const [setId, title] of [
  ["mock-04", "模擬試験 第4回"],
  ["practice-06", "練習 第6回"],
] as const) {
  test(`${title}は、ゲストにはログインの案内が出て、開始できない`, async ({ page }) => {
    await page.goto(`/fe/sets/${setId}`);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    const notice = page.getByTestId("login-required");
    await expect(notice).toContainText("このセットは、ログインすると解けます");
    await expect(notice.getByRole("link", { name: "ログイン・新規登録" })).toHaveAttribute(
      "href",
      `/fe/login?next=/sets/${setId}`,
    );
    await expect(page.getByRole("button", { name: "開始する" })).toHaveCount(0);
  });
}

test("提出前のページの HTML と通信に、正解・解説が含まれていない", async ({ page }) => {
  const aims = questionIdsOf(SET_ID).map(aimOf);
  const bodies: string[] = [];
  // ページが受け取った通信の中身を、すべて集めておく
  page.on("response", async (res) => {
    try {
      bodies.push(await res.text());
    } catch {
      // 中身を読めない通信（転送など）は飛ばす
    }
  });

  await startExam(page);
  for (let i = 0; i < 5; i++) {
    await choose(page, "イ");
    if (i < 4) await page.getByRole("button", { name: "次へ →" }).click();
  }

  const html = await page.content();
  for (const aim of aims) {
    expect(html).not.toContain(aim);
    for (const b of bodies) expect(b).not.toContain(aim);
  }
});

test("閉じて開き直すと、解答と残り時間が戻る（閉じていた間も時間は減る）", async ({ page, context }) => {
  await startExam(page);
  await choose(page, "ウ");
  const url = page.url();

  // 閉じていた間に3分たったことにする（終了時刻を3分早める）
  await page.evaluate((key) => {
    const s = JSON.parse(localStorage.getItem(key)!);
    s.deadline -= 3 * 60 * 1000;
    localStorage.setItem(key, JSON.stringify(s));
  }, SESSION_KEY);
  await page.close();

  // 新しいページで開き直す（localStorage は同じブラウザの中で共有される）
  const page2 = await context.newPage();
  await page2.goto(url);
  await expect(page2.getByRole("button", { name: "ウ", exact: true })).toHaveAttribute("aria-pressed", "true");
  // 25分から3分以上減っている → 「21:xx」か「22:00」
  await expect(page2.getByTestId("timer")).toContainText(/残り時間 2[12]:\d\d/);
});

test("時間切れになると、自動で提出されて結果画面に進む", async ({ page }) => {
  await startExam(page);
  await choose(page, "エ");

  // 残り3秒にして、読み込み直す
  await page.evaluate((key) => {
    const s = JSON.parse(localStorage.getItem(key)!);
    s.deadline = Date.now() + 3000;
    localStorage.setItem(key, JSON.stringify(s));
  }, SESSION_KEY);
  await page.reload();
  await expect(page.getByTestId("timer")).toContainText("残りわずか");

  await expect(page).toHaveURL(/\/result\/guest/, { timeout: 15_000 });
  await expect(page.getByTestId("expl-1")).toContainText("あなたの解答：エ");
});

test("閉じている間に時間切れになっていたら、開いたときに提出される", async ({ page }) => {
  await startExam(page);
  await choose(page, "ア");
  await page.evaluate((key) => {
    const s = JSON.parse(localStorage.getItem(key)!);
    s.deadline = Date.now() - 1000;
    localStorage.setItem(key, JSON.stringify(s));
  }, SESSION_KEY);
  await page.reload();
  await expect(page).toHaveURL(/\/result\/guest/, { timeout: 15_000 });
});

test("解答中に再読み込みしようとすると、確認が出る", async ({ browser }) => {
  // このテストだけは、確認の種類を調べるので、beforeEach の自動 OK とは別のページを使う
  const page = await browser.newPage();
  let dialogType = "";
  page.on("dialog", async (d) => {
    dialogType = d.type();
    await d.accept();
  });
  await startExam(page);
  await choose(page, "ア"); // ブラウザは、一度も操作していないページでは確認を出さないため、先に操作する
  await page.reload();
  expect(dialogType).toBe("beforeunload");
  await page.close();
});

test.describe("本番の CBT に合わせた操作（M5）", () => {
  test("選んだ記号をもう一度押すと、未解答に戻る", async ({ page }) => {
    await startExam(page);
    await choose(page, "ア");
    const button = page.getByRole("button", { name: "ア", exact: true });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByText("選択中：なし")).toBeVisible();
    // 解答終了の確認でも、未解答として数えられている
    await page.getByRole("button", { name: "解答終了" }).click();
    await expect(page.getByRole("dialog")).toContainText("未解答：問1、問2、問3、問4、問5");
  });

  test("白黒反転を入にすると、問題文と解答の欄が反転し、開き直しても残る", async ({ page }) => {
    await startExam(page);
    const toggle = page.getByRole("button", { name: /白黒反転/ });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    // 色の反転は CSS の filter で行うので、計算された filter に invert が入っていることを確かめる
    const filterOf = () => page.getByTestId("exam-main").evaluate((el) => getComputedStyle(el).filter);
    expect(await filterOf()).toContain("invert");

    await page.reload();
    await expect(page.getByRole("button", { name: /白黒反転/ })).toHaveAttribute("aria-pressed", "true");
    expect(await filterOf()).toContain("invert");

    await page.getByRole("button", { name: /白黒反転/ }).click();
    expect(await filterOf()).not.toContain("invert");
  });

  test("境目をドラッグ・キー操作すると、解答の欄の幅が変わり、開き直しても残る", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 }); // 境目は大きい画面でだけ出る
    await startExam(page);
    const separator = page.getByRole("separator", { name: /解答の欄の幅/ });
    const answer = page.getByRole("region", { name: /の解答/ });
    await expect(separator).toHaveAttribute("aria-valuenow", "224");
    const widthOf = async () => (await answer.boundingBox())!.width;
    expect(Math.round(await widthOf())).toBe(224);

    // マウスで境目をつかみ、左へ 100px 動かすと、解答の欄が 100px 広がる
    const box = (await separator.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 100, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(separator).toHaveAttribute("aria-valuenow", "324");
    expect(Math.round(await widthOf())).toBe(324);

    // キーボード：→ で 16px 狭まる
    await separator.focus();
    await page.keyboard.press("ArrowRight");
    await expect(separator).toHaveAttribute("aria-valuenow", "308");

    // 開き直しても、同じ幅
    await page.reload();
    await expect(page.getByRole("separator", { name: /解答の欄の幅/ })).toHaveAttribute("aria-valuenow", "308");
  });
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 740 } });

  test("問題一覧を開いて移動し、解答できる", async ({ page }) => {
    await startExam(page);
    /*
      開発サーバー（npm run dev）では、画面の左下に Next.js の開発用の印（dev overlay。
      エラーやお知らせを出す小さな札）が出ます。2026-11-18 から、この札に「Security Insight」
      （Next.js を新しくするようにというお知らせ）が付いて横に広がり、スマホ幅では
      左下の「問題一覧」ボタンの上に重なって、クリックをさえぎるようになりました。
      開発用の札は本番の画面には出ないので、このテストでは CSS で隠してから操作します。
      （nextjs-portal は、その札を入れている要素の名前です）
    */
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    // スマホでは問題一覧は最初は閉じている
    await expect(page.getByTestId("nav-3")).toBeHidden();
    await page.getByRole("button", { name: "問題一覧" }).click();
    await page.getByTestId("nav-3").click();
    await expect(page.getByText("問3 / 5")).toBeVisible();
    await choose(page, "イ");

    // 横にはみ出していない（横スクロールが出ていない）こと
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
