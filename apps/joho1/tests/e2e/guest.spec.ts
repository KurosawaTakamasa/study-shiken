/*
  共通テスト「情報Ⅰ」のアプリの通し確認（だれでもゲストとして解く。docs/spec/12-joho1.md）。
    1. トップ：試験の概要（出典つき）・模擬試験の回・よくある質問・構造化データ
    2. 模擬試験を始め、すべての空欄にマークして提出すると、得点・大問ごとの得点・解説が出て、記録が端末に残る
    3. 解く前の画面のデータに、正解・解説が入っていない（正解は提出のあとにだけ届く）
    4. 論点の練習：正解をマークすると満点になり、空欄ごとの正誤が出る
    5. スマホ幅（375px）で、トップ・解答・結果の画面が横にはみ出さない
    6. 公開の前なので、どのページも noindex（検索に載せない）。robots.txt と sitemap.xml（公開の前はトップだけ）は出る
    7. フッターに入口のサイトと、利用規約・プライバシーポリシーへのリンクがある
    8. トップのあなたの欄：記録がないとはじめての人向けの案内、1回解くと「次の回を解く」と最近の結果（2026-12-06。ボタンの名前は「続きから」から変えた）
  見本の問題（content/questions/ の j1-0001〜j1-0005）で組んだ見本の回を使います。
  バックエンドは要りません（採点はサーバーアクション）。
*/
import fs from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { expectedPortalOrigin } from "./portal-origin";

/** 模擬試験 第1回に入っている問題の数（content/sets/sets.json から読む。問題を足しても、このテストを直さなくてよいように） */
const MOCK1_COUNT = (
  JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", "sets", "sets.json"), "utf8")) as {
    sets: { id: string; sections: { questionIds: string[] }[] }[];
  }
).sets
  .find((x) => x.id === "j1-mock-01")!
  .sections.flatMap((sec) => sec.questionIds).length;

/** 画面のリンクに出るはずの、入口のサイトの URL（dev の Worker に当てるときは dev の入口。portal-origin.ts） */
const PORTAL = expectedPortalOrigin();

/** 今の問題の、すべての空欄の最初の丸（⓪ か 0）をマークする */
async function markAllFirst(page: Page) {
  const rows = page.getByTestId("answer-sheet").locator('[data-testid^="sheet-row-"]');
  const n = await rows.count();
  for (let i = 0; i < n; i++) await rows.nth(i).getByRole("button").first().click();
}

/** 模擬試験 第1回を始めて、すべての問題のすべての空欄にマークして提出する */
async function solveMock(page: Page) {
  await page.goto("/joho1/sets/j1-mock-01");
  await page.getByRole("button", { name: "模擬試験を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  const tabs = page.getByRole("navigation", { name: "問題の一覧" }).getByRole("button");
  const count = await tabs.count();
  for (let i = 0; i < count; i++) {
    await tabs.nth(i).click();
    await markAllFirst(page);
  }
  await expect(page.getByTestId("open-count")).toHaveText("まだマークしていない空欄 0");
  await page.getByRole("button", { name: "提出する", exact: true }).click();
  await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
  await expect(page.getByTestId("result")).toBeVisible();
}

test("トップ：試験の概要（出典つき）・模擬試験の回・よくある質問", async ({ page }) => {
  await page.goto("/joho1");
  await expect(page.getByRole("heading", { level: 1, name: "共通テスト 情報Ⅰ 模試" })).toBeVisible();
  const facts = page.getByTestId("exam-facts");
  await expect(facts).toContainText("60分・100点");
  await expect(facts.getByRole("link").first()).toHaveAttribute("href", /^https:\/\/www\.dnc\.ac\.jp\//);
  await expect(page.getByTestId("home-sets").getByRole("link")).not.toHaveCount(0);
  await expect(page.getByRole("heading", { name: "よくある質問" })).toBeVisible();
  // 主なボタン（2026-12-01）：模擬試験の第1回の回のページへ直接つながる
  await expect(page.getByTestId("home-first-mock")).toHaveText("模擬試験 第1回を解く（登録なし）");
  await expect(page.getByTestId("home-first-mock")).toHaveAttribute("href", "/joho1/sets/j1-mock-01");

  // 出題の入口のタブ（2026-12-01）：はじめは「模擬試験」。押すと、そのパネルの一覧と大きなボタンが出る
  const entry = page.getByRole("tablist", { name: "出題の入口" });
  await expect(entry.getByRole("tab", { name: "模擬試験" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("link", { name: /模擬試験の一覧を見る/ })).toHaveAttribute("href", "/joho1/mock");
  await entry.getByRole("tab", { name: "論点の練習" }).click();
  await expect(page.getByTestId("home-sets")).toBeHidden();
  await expect(page.getByTestId("home-practice-sets").getByRole("link")).not.toHaveCount(0);
  await expect(page.getByRole("link", { name: /論点の練習の一覧を見る/ })).toHaveAttribute("href", "/joho1/practice");
  // キーボードの → で次のタブ（1問ずつ）へ
  await page.keyboard.press("ArrowRight");
  await expect(entry.getByRole("tab", { name: "1問ずつ" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("home-single-areas").getByRole("link").first()).toHaveAttribute("href", "/joho1/single?area=1");
  await expect(page.getByRole("link", { name: /1問ずつ解く（全\d+問）/ })).toHaveAttribute("href", "/joho1/single");
  // 選んでいないパネルの見出しも HTML に入っている（検索エンジンが読めるように）
  const html = await page.content();
  for (const h of ["模擬試験の回", "論点ごとの練習", "1問ずつ解く"]) expect(html).toContain(h);
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.some((t) => t.includes('"WebSite"'))).toBe(true);
  expect(ld.some((t) => t.includes('"FAQPage"'))).toBe(true);
});

test("模擬試験：60分のタイマーつきで始まり、提出すると得点・大問ごとの得点・解説が出て、記録が端末に残る", async ({ page }) => {
  await page.goto("/joho1/sets/j1-mock-01");
  await page.getByRole("button", { name: "模擬試験を始める" }).click();
  await expect(page.getByRole("timer", { name: "残り時間" })).toHaveText(/残り (60:00|59:\d\d)/);
  // プログラムは行番号つきで表示される
  await page.getByRole("navigation", { name: "問題の一覧" }).getByRole("button", { name: /第3問/ }).click();
  await expect(page.getByTestId("program")).toContainText("(01)");
  await expect(page.getByTestId("program")).toContainText("要素数(Hosu)");

  await solveMock(page);
  await expect(page.getByTestId("score")).toHaveText(/^\d{1,3}$/);
  const sections = page.getByTestId("section-scores");
  await expect(sections).toContainText("第1問");
  await expect(sections).toContainText("第3問");
  await expect(page.getByTestId("result-question")).toHaveCount(MOCK1_COUNT);
  // 満点でなかった問題の解説は開いていて、トレース表が見える（第3問は ⓪ ばかりでは満点にならない）
  // 解説のトレース表（問題が増えたので、いくつかある。少なくとも1つ出ていればよい）
  await expect(page.getByTestId("trace-table").first()).toBeVisible();
  await expect(page.getByTestId("save-note")).toContainText("この端末のブラウザの中だけ");
  // 次にやること（2026-12-01）：次の回へのボタンと、得点の割合が低かったところの練習・記事へのリンク
  await expect(page.getByTestId("next-set-link")).toHaveAttribute("href", /^\/joho1\/sets\/j1-mock-02$/);
  await expect(page.getByTestId("weak-spots").getByRole("link", { name: "論点の練習" })).toHaveAttribute("href", /^\/joho1\/practice#area-\d$/);

  // 記録のページに、今の回が残っている
  await page.goto("/joho1/record");
  await expect(page.getByTestId("local-note")).toContainText("サーバーには送りません");
  await expect(page.getByTestId("guest-records")).toContainText("模擬試験 第1回");
});

test("回のページ：見出しに試験名と論点名、中身の論点は論点のページへのリンク、関連する解説記事", async ({ page }) => {
  await page.goto("/joho1/sets/j1-mock-01");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("共通テスト 情報Ⅰ模擬試験 第1回");
  await page.getByTestId("set-contents").locator("summary").click();
  await expect(page.getByTestId("set-contents").getByRole("link").first()).toHaveAttribute("href", /^\/joho1\/topics\/[A-Z]\d{2}$/);
  await expect(page.getByTestId("set-articles").getByRole("link").first()).toHaveAttribute("href", /^\/joho1\/articles\//);

  // 論点の練習の回は、記号だけでなく論点の名前も見出しに入る
  await page.goto("/joho1/practice");
  await page.getByTestId("topic-sets-S01").getByRole("link").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("（S01）の練習 第1回");
});

test("解く前の画面のデータに、正解・解説が入っていない", async ({ page }) => {
  // 始める前と、始めたあと（startExam の応答を受け取ったあと）のページの中身に、key にしかない項目名・文が出ないこと
  const responses: string[] = [];
  page.on("response", async (r) => {
    if (r.request().method() === "POST") responses.push(await r.text().catch(() => ""));
  });
  await page.goto("/joho1/sets/j1-mock-01");
  await page.getByRole("button", { name: "模擬試験を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  const all = (await page.content()) + responses.join("\n");
  expect(responses.length).toBeGreaterThan(0); // サーバーアクションの応答を本当に受け取っている
  expect(all).not.toContain('"answer"');
  expect(all).not.toContain('"expl"');
  expect(all).not.toContain('"blankNotes"');
  expect(all).not.toContain("1日目には前の日がない"); // j1-0001 の key の解説の文
});

test("論点の練習：正解をマークすると満点になり、空欄ごとの正誤が出る", async ({ page }) => {
  await page.goto("/joho1/practice");
  await page.getByTestId("topic-sets-S01").getByRole("link").first().click();
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByRole("timer")).toHaveCount(0); // 練習は時間なし
  await page.getByRole("button", { name: "ア に ② をマーク" }).click();
  await page.getByRole("button", { name: "イ に ⓪ をマーク" }).click();
  await page.getByRole("button", { name: "ウ に ① をマーク" }).click();
  // 同じ丸をもう一度押すと消え、また押すと塗れる
  await page.getByRole("button", { name: "ウ に ① をマーク" }).click();
  await expect(page.getByRole("button", { name: "ウ に ① をマーク" })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "ウ に ① をマーク" }).click();
  await page.getByRole("button", { name: "提出する", exact: true }).click();
  await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
  await expect(page.getByTestId("score")).toHaveText("5");
  // 満点の問題の解説は閉じている。開くと、空欄ごとの正誤（◯）と出典が見える
  await page.getByRole("button", { name: "解説を見る" }).click();
  await expect(page.getByText("◯", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("出典（内容を確かめた資料）")).toBeVisible();
  // 解説の下に、この問題の論点の用語へのリンクがある（用語のページへ進める）
  await expect(page.getByTestId("result-related-words").getByRole("link").first()).toHaveAttribute("href", /^\/joho1\/words\//);
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("トップ・解答・結果の画面が横にはみ出さない", async ({ page }) => {
    const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    await page.goto("/joho1");
    expect(await noOverflow()).toBe(true);
    await page.goto("/joho1/sets/j1-mock-01");
    await page.getByRole("button", { name: "模擬試験を始める" }).click();
    await page.getByRole("navigation", { name: "問題の一覧" }).getByRole("button", { name: /第3問/ }).click();
    await expect(page.getByTestId("program")).toBeVisible();
    expect(await noOverflow()).toBe(true);
    await solveMock(page);
    expect(await noOverflow()).toBe(true);
  });
});

test("公開のあと（2026-11-29〜）：主なページは noindex がなく、sitemap.xml に回・用語・記事が載る", async ({ page, request }) => {
  for (const path of ["/", "/mock", "/practice", "/sets/j1-mock-01"]) {
    await page.goto(path === "/" ? "/joho1" : `/joho1${path}`); // 住所の頭 /joho1 を付けて開く（2026-12-21）
    // robots のメタタグがないページもあるので、待たずに今ある分だけを読む（なければ空の文字）
    const robots = await page.evaluate(() => document.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "");
    expect(robots, path).not.toMatch(/noindex/);
  }
  await page.goto("/joho1");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://study-shiken.com/joho1");
  const robots = await (await request.get("/joho1/robots.txt")).text();
  expect(robots).toContain("Sitemap: https://study-shiken.com/joho1/sitemap.xml");
  const sitemap = await (await request.get("/joho1/sitemap.xml")).text();
  // トップは最後に / を付けない（/joho1/ は /joho1 へ転送されるため）
  expect(sitemap).toContain("<loc>https://study-shiken.com/joho1</loc>");
  for (const loc of ["/sets/j1-mock-01", "/words/array", "/articles/joho1-overview"]) {
    expect(sitemap).toContain(loc);
  }
  // 端末の中の記録のページは、人ごとに中身が違うので載せない
  expect(sitemap).not.toContain("/record");
});

test("フッターに、入口のサイトと、入口の利用規約・プライバシーポリシーへのリンクがある", async ({ page }) => {
  await page.goto("/joho1");
  const footer = page.locator("footer");
  await expect(footer.getByTestId("portal-link")).toHaveAttribute("href", PORTAL);
  await expect(footer.getByRole("link", { name: "利用規約" })).toHaveAttribute("href", `${PORTAL}/legal/terms`);
  await expect(footer.getByRole("link", { name: "プライバシーポリシー" })).toHaveAttribute("href", `${PORTAL}/legal/privacy`);
  await expect(footer).toContainText("大学入試センターとは関係のない非公式の学習サイト");
});

test("トップのあなたの欄：記録がないと、はじめての人向けの案内。1回解いて戻ると、次の回を解くボタンと最近の結果が出る（2026-12-06）", async ({ page }) => {
  // 記録がない形（Playwright はテストごとに新しいブラウザなので、localStorage は空）
  await page.goto("/joho1");
  await expect(page.getByTestId("home-first")).toBeVisible();
  await expect(page.getByTestId("home-member")).toHaveCount(0);
  // このサイトはアカウントがないので、登録・ログインはすすめない
  await expect(page.getByTestId("home-guest")).toHaveCount(0);

  // 1回解いてからトップに戻ると、「おかえりなさい」の欄に変わる
  await solveMock(page);
  await page.goto("/joho1");
  const member = page.getByTestId("home-member");
  await expect(member).toBeVisible();
  // 記録のある人（ログインしている人）には、欄がヒーローより上に出て、ヒーローは題名と短い一文だけになる（packages/ui/src/mobile.css の 7章）
  await expect(page.locator("html")).toHaveClass(/home-member/);
  await expect(page.locator(".hero-panel .hero-member-only")).toBeVisible();
  await expect(page.locator(".hero-panel .hero-guest-only").first()).toBeHidden();
  expect((await member.boundingBox())!.y).toBeLessThan((await page.locator(".hero-panel").boundingBox())!.y);
  await expect(member.getByRole("heading", { name: "おかえりなさい" })).toBeVisible();
  // 途中の解答の再開ではなく、次の回を始めるボタンなので「次の回を解く」（「続きから」は使わない）
  await expect(page.getByTestId("home-continue")).toBeVisible();
  await expect(page.getByTestId("home-continue")).toContainText("次の回を解く");
  await expect(page.getByTestId("home-continue")).not.toContainText("続きから");
  await expect(page.getByTestId("home-recent")).toContainText("模擬試験");
  await expect(page.getByTestId("home-first")).toHaveCount(0);
});
