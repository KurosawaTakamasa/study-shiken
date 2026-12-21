/*
  高校生物 演習のアプリの通し確認（ゲストだけのアプリ。docs/spec/11-biology.md）。
    1. トップ：公式の事実（出典つき）・回の一覧・よくある質問・フッターのリンクが出る
    2. 模擬試験：すべての解答番号に答えて提出すると、得点・分野別・問う力別・解説が出て、この端末の記録に残る
    3. 解く前の画面のデータに、正解・解説が入っていない（正解は提出のあとにだけ届く）
    4. スマホ幅（375px）で、トップ・解答画面（グラフ・図・表）・結果の画面が横にはみ出さない
    5. 公開のあと（2026-11-29〜）：主なページは noindex がなく、robots.txt が sitemap を知らせる
    6. トップのあなたの欄：記録がないとはじめての人向けの案内、1回解くと「次の回を解く」と最近の結果（2026-12-06。ボタンの名前は「続きから」から変えた）
  バックエンドは使わない（採点はサーバーアクション）。開発サーバー（npm run dev。3004番）で動かす。
*/
import { expect, test, type Page } from "@playwright/test";

/*
  dev（確かめ用）の Worker に当てているか。dev の組み立ては、どのページも noindex・robots.txt は Disallow にしてある
  （src/app/robots.ts。2026-12-02）ので、「検索に載せるページに noindex がない」の確かめは、dev では飛ばします
  （dev の noindex は tests/e2e/dev-site.spec.ts で確かめる）。
  dev の URL は https://study-shiken-<アプリ>-dev.<workers.dev の名前>。workers.dev の名前は個人の名前を含むので書かず、形で見分けます。
*/
const IS_DEV_SITE = /^https:\/\/study-shiken-[a-z0-9]+-dev\./.test(process.env.E2E_BASE_URL ?? "");

/*
  入口のサイトの URL（フッターのリンクの行き先）。
  dev の Worker（npm run deploy:dev で出したもの）に当てるときは、dev の入口へリンクするので
  （src/lib/brand.ts の PORTAL_ORIGIN）、E2E_PORTAL_ORIGIN にその URL を入れて動かす。入れないときは本番の入口。
*/
const PORTAL = process.env.E2E_PORTAL_ORIGIN ?? "https://study-shiken.com";

/** 模擬試験の第1回（content/sets/sets.json。2026-11-29 に問題が reviewed になり、見本の回から正式な回に変えた） */
const MOCK_ID = "bio-kiso-mock-01";

/** 画面の幅より中身が広くなっていないか（横にはみ出していないか） */
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

/**
 * 今の中問の、すべての解答番号で、まだ選んでいない最初の記号を押す。
 * 順不同の「2つ選べ」で同じ記号を選ばないよう、解答番号ごとに何番めの記号を押すかをずらす。
 */
async function answerCurrent(page: Page) {
  const rows = page.getByTestId("mark-row");
  const n = await rows.count();
  for (let i = 0; i < n; i++) await rows.nth(i).getByRole("button").nth(i % 2).click();
}

/** 模擬試験を始めて、すべての中問に答えて提出する */
async function solveMock(page: Page) {
  await page.goto(`/bio/sets/${MOCK_ID}`);
  await page.getByRole("button", { name: "模擬試験を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  const items = await page.getByRole("navigation", { name: "問題の一覧" }).getByRole("button").count();
  for (let i = 0; i < items; i++) {
    await answerCurrent(page);
    if (i < items - 1) await page.getByRole("button", { name: "次へ" }).click();
  }
  await expect(page.getByTestId("answered-count")).toHaveText(/解答済み (\d+) \/ \1$/);
  await page.getByRole("button", { name: "提出する", exact: true }).click();
  await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
  await expect(page.getByTestId("result")).toBeVisible();
}

test("トップ：公式の事実（出典と確認日）・回の一覧・よくある質問・フッター", async ({ page }) => {
  await page.goto("/bio");
  // h1 には試験名の小さい行とアプリの名前が入る（2026-12-01 の SEO の点検）
  await expect(page.getByRole("heading", { level: 1 })).toContainText("共通テスト「生物基礎」");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("高校生物 演習");
  // 主なボタンは、模擬試験の第1回のページへ直接つながる。一覧へは2番めのリンク（2026-12-01）
  await expect(page.getByRole("link", { name: "模擬試験 第1回を解く（登録なし）" })).toHaveAttribute("href", `/bio/sets/${MOCK_ID}`);
  await expect(page.getByRole("link", { name: "模擬試験の一覧を見る" })).toHaveAttribute("href", "/bio/mock");
  await expect(page.getByTestId("exam-facts")).toContainText("60分");
  await expect(page.getByText(/出典（2026-11-29 に確認）/)).toBeVisible();
  await expect(page.getByRole("link", { name: /令和9年度大学入学者選抜に係る大学入学共通テスト実施要項/ })).toHaveAttribute("href", /dnc\.ac\.jp/);
  await expect(page.getByTestId("home-sets").getByRole("link").first()).toBeVisible();
  // 出題の入口のタブ（2026-12-01）。はじめは「模擬試験」のパネルが見え、ほかのパネルは隠れている（HTML には入っている）
  const entry = page.getByTestId("home-entry");
  await expect(entry.getByRole("tab")).toHaveText(["模擬試験", "章別の練習", "1問ずつ"]);
  await expect(entry.getByRole("tab", { name: "模擬試験" })).toHaveAttribute("aria-selected", "true");
  await expect(entry.getByTestId("home-tab-mock-sets").getByRole("link").first()).toBeVisible();
  await expect(entry.getByRole("link", { name: "模擬試験の一覧へ" })).toHaveAttribute("href", "/bio/mock");
  await expect(entry.getByRole("link", { name: "章別の練習の一覧へ" })).toBeHidden();
  // 「章別の練習」を押すと、そのパネルに切り替わる。キーボードの → で「1問ずつ」へ移れる
  await entry.getByRole("tab", { name: "章別の練習" }).click();
  await expect(entry.getByRole("link", { name: "章別の練習の一覧へ" })).toHaveAttribute("href", "/bio/practice");
  // 章別の練習のパネルは、各章の第1回（回のある章の数だけ。どれも「第1回」）
  const practiceLinks = entry.getByTestId("home-tab-practice-sets").getByRole("link");
  expect(await practiceLinks.count()).toBeGreaterThan(1);
  for (const link of await practiceLinks.all()) await expect(link).toContainText(/第\d章 .+ 第1回/);
  await expect(entry.getByRole("link", { name: "模擬試験の一覧へ" })).toBeHidden();
  await page.keyboard.press("ArrowRight");
  await expect(entry.getByRole("tab", { name: "1問ずつ" })).toHaveAttribute("aria-selected", "true");
  await expect(entry.getByRole("link", { name: "第3章 ヒトの体の調節を1問ずつ" })).toHaveAttribute("href", "/bio/single?field=3");
  await expect(entry.getByRole("link", { name: "1問ずつ解く" })).toHaveAttribute("href", "/bio/single");
  await expect(page.getByRole("heading", { name: "よくある質問" })).toBeVisible();
  const footer = page.locator("footer");
  await expect(footer.getByTestId("portal-link")).toHaveAttribute("href", PORTAL);
  await expect(footer.getByRole("link", { name: "利用規約" })).toHaveAttribute("href", `${PORTAL}/legal/terms`);
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.some((t) => t.includes('"FAQPage"'))).toBe(true);
});

test("模擬試験：全部に答えて提出すると、得点・分野別・問う力別・解説が出て、この端末の記録に残る", async ({ page }) => {
  await page.goto("/bio/mock");
  await page.getByTestId("mock-sets").getByRole("link").first().click();
  await expect(page.getByRole("radio", { name: /30分/ })).toBeChecked();
  await solveMock(page);
  await expect(page.getByTestId("score")).toHaveText(/^\d+ \/ \d+点$/);
  await expect(page.getByRole("heading", { name: "分野別の正答率" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "問う力ごとの正答率" })).toBeVisible();
  await expect(page.getByTestId("explanation").first()).toBeVisible();
  await expect(page.getByTestId("save-note")).toContainText("この端末");
  // 次の回を解くボタン（2026-12-01）。第1回の次は第2回
  await expect(page.getByTestId("result-next-set")).toHaveAttribute("href", "/bio/sets/bio-kiso-mock-02");
  // いちばん正答率が低かった章の案内（全問正解でなければ出る）。練習・記事（または記事の一覧）・用語へのリンク
  const weak = page.getByTestId("result-weak-field");
  if (await weak.count()) {
    await expect(weak.getByRole("link", { name: /を解く$/ })).toHaveAttribute("href", /^\/bio\/sets\/bio-kiso-c\d-01$/);
    await expect(weak.getByRole("link", { name: /^第\d章の用語を見る$/ })).toBeVisible();
  }
  // この端末の記録のページに、今の結果が出る
  await page.goto("/bio/history");
  await expect(page.getByTestId("history")).toContainText("模擬試験");
});

test("模擬試験：残り時間が出て、「2つ選べ」の問題には案内が出る", async ({ page }) => {
  await page.goto(`/bio/sets/${MOCK_ID}`);
  await page.getByRole("button", { name: "模擬試験を始める" }).click();
  await expect(page.getByRole("timer", { name: "残り時間" })).toHaveText(/残り (30:00|29:\d\d)/);
  await expect(page.getByTestId("question")).toBeVisible();
  /*
    「2つ選べ」の問題を探す。模擬試験の第1回にはないので、それがある章別の練習 第1回（bio-0002・0003 が入っている）で確かめる
    （2026-11-29 に見本の回が正式な回に変わったため）
  */
  await page.goto("/bio/sets/bio-kiso-c1-01");
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  const nav = page.getByRole("navigation", { name: "問題の一覧" }).getByRole("button");
  for (let i = 0; i < (await nav.count()); i++) {
    await nav.nth(i).click();
    if ((await page.getByTestId("multi-note").count()) > 0) break;
  }
  await expect(page.getByTestId("multi-note").first()).toContainText("解答の順序は問いません");
});

test("解く前の画面のデータに、正解・解説が入っていない", async ({ page }) => {
  // 始める前と、始めたあと（startExam の応答を受け取ったあと）のページの中身に、key にしかない項目・文が出ないこと
  const responses: string[] = [];
  page.on("response", async (r) => {
    if (r.request().method() === "POST") responses.push(await r.text().catch(() => ""));
  });
  await page.goto(`/bio/sets/${MOCK_ID}`);
  await page.getByRole("button", { name: "模擬試験を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  const all = (await page.content()) + responses.join("\n");
  expect(responses.length).toBeGreaterThan(0);
  expect(all).not.toContain('"answer"');
  expect(all).not.toContain('"expl"');
  expect(all).not.toContain('"choiceNotes"');
  expect(all).not.toContain('"sources"');
  expect(all).not.toContain("反応が止まったら"); // bio-0001 の解説の文
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("トップ・解答画面（グラフ・図・表）・結果の画面が横にはみ出さない", async ({ page }) => {
    await page.goto("/bio");
    expect(await noOverflow(page)).toBe(true);
    await page.goto(`/bio/sets/${MOCK_ID}`);
    await page.getByRole("button", { name: "模擬試験を始める" }).click();
    await expect(page.getByTestId("question")).toBeVisible();
    // すべての中問を開いて確かめる（グラフ・図・会話文・組合せの表がある）
    const nav = page.getByRole("navigation", { name: "問題の一覧" }).getByRole("button");
    // 模擬試験は6つの中問（6分野。第1〜3問の A・B）
    await expect(nav).toHaveCount(6);
    for (let i = 0; i < (await nav.count()); i++) {
      await nav.nth(i).click();
      expect(await noOverflow(page), `中問 ${i + 1}`).toBe(true);
    }
    await solveMock(page);
    // 解説をすべて開いてから確かめる（開くとボタンの名前が「解説を閉じる」に変わるので、残っている最初のものを順に押す）
    const open = page.getByRole("button", { name: "解説を見る", exact: true });
    while ((await open.count()) > 0) await open.first().click();
    expect(await noOverflow(page)).toBe(true);
  });
});

test("公開のあと（2026-11-29〜）：主なページは noindex がなく、robots.txt が sitemap を知らせる", async ({ page, request }) => {
  test.skip(IS_DEV_SITE, "dev の Worker は、どのページも noindex にしてあるため（ファイル内の IS_DEV_SITE の説明）");
  for (const path of ["/", "/mock", "/practice", `/sets/${MOCK_ID}`]) {
    const res = await page.goto(path === "/" ? "/bio" : `/bio${path}`); // 住所の頭 /bio を付けて開く（2026-12-21）
    // robots のメタタグがないページもあるので、待たずに今ある分だけを読む（なければ空の文字）
    const robots = await page.evaluate(() => document.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "");
    expect(robots, path).not.toMatch(/noindex/);
    expect(res?.headers()["x-robots-tag"] ?? "", path).not.toContain("noindex");
  }
  const robots = await (await request.get("/bio/robots.txt")).text();
  expect(robots).toContain("Sitemap: https://study-shiken.com/bio/sitemap.xml");
});

test("トップのあなたの欄：記録がないと、はじめての人向けの案内。1回解いて戻ると、次の回を解くボタンと最近の結果が出る（2026-12-06）", async ({ page }) => {
  // 記録がない形（Playwright はテストごとに新しいブラウザなので、localStorage は空）
  await page.goto("/bio");
  await expect(page.getByTestId("home-first")).toBeVisible();
  await expect(page.getByTestId("home-member")).toHaveCount(0);
  // このサイトはアカウントがないので、登録・ログインはすすめない
  await expect(page.getByTestId("home-guest")).toHaveCount(0);

  // 1回解いてからトップに戻ると、「おかえりなさい」の欄に変わる
  await solveMock(page);
  await page.goto("/bio");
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
