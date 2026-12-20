/*
  AWS AI プラクティショナーのアプリの通し確認（ゲスト。MX-7。2026-11-29 に決まった回の形に書き直した）。
    1. 分野別の練習 第1回を始め、全問に答えて提出すると、結果（正答率・分野別・解説）と「記録に残らない」案内が出る
    2. 解く前の画面のデータに、正解が入っていない（正解は提出のあとにだけ届く）
    3. スマホ幅（375px）で、トップ・練習・結果の画面が横にはみ出さない
    4. 模擬試験 第1回は65問・残り時間つき。複数選択は決められた数を選ぶまで「解答済み」にならない
    5. ゲストの範囲の外の回（第2回）は、開始ボタンのかわりにログインの案内が出る
       （サーバーアクションを直接呼んでも断られることは、単体テスト src/app/actions.test.ts で確かめる）
  バックエンド（sandbox）がなくても動く（ゲストはサーバーアクションで解くため）。
*/
import { expect, test, type Page } from "@playwright/test";

/**
 * 画面のリンクに出るはずの、入口のサイトの URL を決める。
 *
 * dev の Worker に当てるとき（E2E_BASE_URL が https://study-shiken-aif-dev.〈アカウントの workers.dev の名前〉）は、
 * dev のビルドが dev の入口（https://study-shiken-portal-dev.〈同じ名前〉）へリンクする（package.json の deploy:dev。CF-8）。
 * アカウントの workers.dev の名前は個人の名前を含むので、ここに書かず、E2E_BASE_URL から作ります。
 * ほかの形の URL に当てるときは、E2E_PORTAL_ORIGIN で入口の URL を渡せます。
 *
 * @returns 入口のサイトの URL（最後の / なし）
 */
function expectedPortalOrigin(): string {
  if (process.env.E2E_PORTAL_ORIGIN) return process.env.E2E_PORTAL_ORIGIN;
  const base = process.env.E2E_BASE_URL;
  if (base) {
    const url = new URL(base);
    if (url.hostname.startsWith("study-shiken-aif-dev.")) {
      return `${url.protocol}//${url.hostname.replace(/^study-shiken-aif-dev\./, "study-shiken-portal-dev.")}`;
    }
  }
  return "https://study-shiken.com";
}

const PORTAL = expectedPortalOrigin();


/** 今の問題に、決められた数だけ選択肢を選ぶ（単一は1つ、複数選択は「（2つ選択）」の数） */
async function answerCurrent(page: Page) {
  // 問題が出るのを待ってから「◯つ選択」を数える（count() は待たないので、読み込みの途中だと 0 になり、1つしか選ばないことがあった）
  await expect(page.getByTestId("question").getByRole("button").first()).toBeVisible();
  const note = page.getByTestId("multi-note");
  const need = (await note.count()) > 0 ? Number((await note.textContent())?.match(/（(\d)つ選択）/)?.[1] ?? 1) : 1;
  const choices = page.getByTestId("question").getByRole("button", { pressed: false });
  for (let i = 0; i < need; i++) await choices.first().click();
}

/** 分野1の練習を始めて、全問に答えて提出する */
async function solvePractice(page: Page) {
  await page.goto("/aif/sets/aif-p1-01");
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  for (let i = 0; i < 10; i++) {
    await answerCurrent(page);
    if (i < 9) await page.getByRole("button", { name: "次へ" }).click();
  }
  await expect(page.getByTestId("answered-count")).toHaveText("解答済み 10 / 10");
  await page.getByRole("button", { name: "提出する", exact: true }).click();
  await page.getByTestId("confirm-submit").getByRole("button", { name: "提出する（採点）" }).click();
  await expect(page.getByTestId("result")).toBeVisible();
}

test("分野別の練習：10問に答えて提出すると、正答率・分野別の正答率・解説が出る", async ({ page }) => {
  await solvePractice(page);
  await expect(page.getByTestId("score-rate")).toHaveText(/^\d{1,3}%$/);
  await expect(page.getByRole("heading", { name: "分野別の正答率" })).toBeVisible();
  // 10問分の正誤（◯ 正解 か × 不正解）が並ぶ（解説の中の「正解」の欄は「B（不正解）」の言い方なので、数に入らない）
  await expect(page.getByText(/^(◯ 正解|× 不正解)$/)).toHaveCount(10);
  // 解説を開くと、「分類」「正解」「解説」の見出しで区切られている
  await page.getByRole("button", { name: "解説を見る" }).first().click();
  const sections = page.getByTestId("answer-sections").first();
  for (const name of ["分類", "正解", "解説"]) {
    await expect(sections.getByRole("heading", { name, exact: true })).toBeVisible();
  }
  await expect(page.getByTestId("save-note")).toContainText("記録に残りません");
  // ゲストの「次の回」は、ログインなしで解ける次の分野の第1回（2026-12-01）
  await expect(page.getByTestId("next-set-link")).toHaveAttribute("href", "/aif/sets/aif-p2-01");
});

test("選択肢にマウスを乗せると、マウスの形が指（pointer）になる（2026-11-29）", async ({ page }) => {
  await page.goto("/aif/sets/aif-p1-01");
  await page.getByRole("button", { name: "練習を始める" }).click();
  const choice = page.getByTestId("question").getByRole("button").first();
  await expect(choice).toHaveCSS("cursor", "pointer");
});

test("解く前の画面のデータに、正解・解説が入っていない", async ({ page }) => {
  // 始める前と、始めたあと（startExam の応答を受け取ったあと）のページの中身に、key にしかない項目名が出ないこと
  const responses: string[] = [];
  page.on("response", async (r) => {
    if (r.request().method() === "POST") responses.push(await r.text().catch(() => ""));
  });
  await page.goto("/aif/sets/aif-p2-01");
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  const all = (await page.content()) + responses.join("\n");
  expect(all).not.toContain('"explanation"');
  expect(all).not.toContain('"expl"'); // 読みやすい形の解説（2026-11-29）も、提出の前には届かない
  expect(all).not.toContain('"answer":[');
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("トップ・練習・結果の画面が横にはみ出さない", async ({ page }) => {
    const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    await page.goto(("/aif"));
    expect(await noOverflow()).toBe(true);
    await solvePractice(page);
    expect(await noOverflow()).toBe(true);
  });
});

test("模擬試験：65問・残り時間つきで始まり、複数選択は決められた数を選ぶまで解答済みにならない", async ({ page }) => {
  await page.goto("/aif/mock");
  await expect(page.getByTestId("mock-sets").getByRole("link")).toHaveCount(6);
  await page.getByRole("link", { name: /模擬試験 第1回/ }).click();
  await page.getByRole("button", { name: "模擬試験を始める" }).click();
  await expect(page.getByText("問1 / 65")).toBeVisible();
  await expect(page.getByRole("timer", { name: "残り時間" })).toHaveText(/残り (90:00|89:\d\d)/);
  await expect(page.getByRole("navigation", { name: "問題番号の一覧" }).getByRole("button")).toHaveCount(65);

  // 複数選択の問題を探す（番号の一覧から順に開く）
  for (let i = 0; i < 65; i++) {
    if ((await page.getByTestId("multi-note").count()) > 0) break;
    await page.getByRole("button", { name: "次へ" }).click();
  }
  const note = page.getByTestId("multi-note");
  await expect(note).toBeVisible();
  const choices = page.getByTestId("question").getByRole("button", { pressed: false });
  await choices.first().click();
  await expect(page.getByTestId("answered-count")).toHaveText("解答済み 0 / 65"); // 1つだけでは解答済みにならない
  await choices.first().click();
  await expect(page.getByTestId("answered-count")).toHaveText("解答済み 1 / 65");
});

test("ゲストの範囲の外の回（第2回）は、ログインの案内が出て、始められない", async ({ page }) => {
  for (const id of ["aif-mock-02", "aif-p3-02"]) {
    await page.goto(`/aif/sets/${id}`);
    await expect(page.getByTestId("login-required")).toBeVisible();
    await expect(page.getByRole("button", { name: /始める/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "ログイン・新規登録" })).toHaveAttribute("href", `/login?next=%2Fsets%2F${id}`);
  }
  // 一覧の印も、第1回は「登録なしで解けます」、第2回は「ログインすると解けます」
  await page.goto("/aif/practice");
  const p1 = page.getByTestId("practice-sets-1").getByRole("link");
  await expect(p1.first()).toContainText("登録なしで解けます");
  await expect(p1.nth(1)).toContainText("ログインすると解けます");
});

test("ゲストが1問ずつ・マイページを開くと、ログインの案内が出る", async ({ page }) => {
  await page.goto("/aif/single");
  await expect(page.getByTestId("single-login")).toBeVisible();
  await page.goto("/aif/mypage");
  await expect(page.getByTestId("mypage-login")).toBeVisible();
});

test("検索に載せる設定：トップは noindex なしで正規の URL があり、robots.txt と sitemap.xml が出る（2026-11-29 公開）", async ({ page, request }) => {
  await page.goto(("/aif"));
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://study-shiken.com/aif");
  const robots = await (await request.get("/aif/robots.txt")).text();
  expect(robots).toContain("Sitemap: https://study-shiken.com/aif/sitemap.xml");
  const sitemap = await (await request.get("/aif/sitemap.xml")).text();
  expect(sitemap).toContain("https://study-shiken.com/aif/sets/aif-mock-01");
  expect(sitemap).not.toContain("/mypage");
  // 利用者ごとのページは検索に載せない
  await page.goto("/aif/mypage");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("フッターに、入口のサイト（試験を選ぶ）と、入口の利用規約・プライバシーポリシーへのリンクがある（2026-11-29）", async ({ page }) => {
  await page.goto(("/aif"));
  const footer = page.locator("footer");
  await expect(footer.getByTestId("portal-link")).toHaveAttribute("href", PORTAL);
  await expect(footer.getByRole("link", { name: "利用規約" })).toHaveAttribute("href", `${PORTAL}/legal/terms`);
  await expect(footer.getByRole("link", { name: "プライバシーポリシー" })).toHaveAttribute(
    "href",
    `${PORTAL}/legal/privacy`,
  );
});

test("SEO（2026-11-29）：解説記事・構造化データ・回のページの説明とテーマ", async ({ page }) => {
  // 記事の一覧から記事を開ける。記事には出典とパンくずがある
  await page.goto("/aif/articles");
  // 記事は12本（2026-11-29 に分野ごとの8本を足した。src/lib/articles.ts）
  await expect(page.getByTestId("article-list").getByRole("link")).toHaveCount(12);
  await page.getByRole("link", { name: /AIF-C01）とは/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("AWS 認定 AI プラクティショナー");
  await expect(page.getByRole("heading", { name: "出典" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "パンくず" })).toBeVisible();
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.some((t) => t.includes('"Article"'))).toBe(true);
  expect(ld.some((t) => t.includes('"FAQPage"'))).toBe(true);

  // トップ：よくある質問と、WebSite・FAQPage の構造化データ
  await page.goto(("/aif"));
  await expect(page.getByRole("heading", { name: "よくある質問" })).toBeVisible();
  const top = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(top.some((t) => t.includes('"WebSite"'))).toBe(true);

  // 回のページ：回ごとの説明と、この回で出るテーマ
  await page.goto("/aif/sets/aif-p3-02");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /分野3「基盤モデルの応用」の練習 第2回/);
  await page.getByTestId("set-topics").locator("summary").click();
  await expect(page.getByTestId("set-topics").getByRole("listitem")).toHaveCount(10);
});

/*
  トップの「出題モード」のタブ（2026-12-01 UI の見直し。packages/ui/src/Tabs.tsx）。
  3つのタブを切り替えられ、選んでいないパネルの中身も HTML に入っている（検索エンジンが読めるように）。
*/
test("トップの出題モードは、模擬試験・分野別の練習・1問ずつのタブで切り替えられる", async ({ page }) => {
  await page.goto(("/aif"));
  const tabs = page.getByRole("tablist", { name: "出題の入口" });
  await expect(tabs.getByRole("tab")).toHaveText(["模擬試験", "分野別の練習", "1問ずつ"]);
  // はじめは模擬試験のパネル。回のリンクと、一覧への大きなボタンがある
  // exact：最初の画面の「模擬試験 第1回を解く（登録なし）」と区別するため
  await expect(page.getByRole("link", { name: "模擬試験 第1回", exact: true })).toHaveAttribute("href", "/aif/sets/aif-mock-01");
  await expect(page.getByTestId("home-mode-mock")).toHaveAttribute("href", "/aif/mock");
  // 選んでいないパネルも HTML には入っている（hidden で隠しているだけ）
  await expect(page.getByTestId("home-mode-single")).toBeAttached();
  await expect(page.getByTestId("home-mode-single")).toBeHidden();

  await tabs.getByRole("tab", { name: "分野別の練習" }).click();
  await expect(page.getByTestId("home-mode-practice")).toBeVisible();
  await expect(page.getByRole("link", { name: /分野1の練習 第1回/ })).toHaveAttribute("href", "/aif/sets/aif-p1-01");

  // キーボードの → で次のタブへ移る
  await tabs.getByRole("tab", { name: "分野別の練習" }).press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "1問ずつ" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("home-mode-single")).toHaveAttribute("href", "/aif/single");
  // ゲストには、1問ずつのパネルの先頭に、ログインなしで解ける回への案内と、ログインが要るリンクの印が出る（2026-12-01）
  await expect(page.getByTestId("single-guest-guide").getByRole("link").first()).toHaveAttribute("href", "/aif/sets/aif-mock-01");
  await expect(page.getByRole("tabpanel").getByText("無料登録で使えます").first()).toBeVisible();
});

test("トップの最初の画面：無料・全問解説つき・回の数と、第1回へ直接つなぐボタン（「登録なし」の案内はボタンの1か所だけ。2026-12-06）", async ({ page }) => {
  await page.goto(("/aif"));
  await expect(page.getByTestId("home-highlights").getByRole("listitem")).toHaveText([
    "無料",
    "全問解説つき",
    /^模擬試験 全\d+回$/,
    // 「対応」の札（2026-12-06 H-2。文は packages/roadmap/src/nodes.ts の coverage）
    "試験 AIF-C01 に対応",
  ]);
  // 札の注・確認日・出典（「試験のかたち」の節。出典は AWS の公式のページで、新しいタブで開く）
  const note = page.getByTestId("coverage-note");
  await expect(note).toContainText("試験ガイドの5分野と配点に合わせています。");
  await expect(note).toContainText(/\d{4}年\d{1,2}月\d{1,2}日に確認/);
  await expect(note.getByRole("link", { name: "AWS の試験ガイド" })).toHaveAttribute("href", /docs\.aws\.amazon\.com\/ja_jp\/aws-certification\/latest\/ai-practitioner-01\//);
  await expect(note.getByRole("link").first()).toHaveAttribute("target", "_blank");
  await expect(page.getByTestId("home-start-mock")).toHaveText("模擬試験 第1回を解く（登録なし）");
  // ほかの場所（ヒーローの注記・あなたの欄）では「ログインしなくても」「登録しなくても」をくり返さない
  await expect(page.getByText(/ログインしなくても解けます（結果は保存されません）/)).toHaveCount(0);
  await expect(page.getByTestId("home-guest")).not.toContainText("登録せず");
  await expect(page.getByTestId("home-start-mock")).toHaveAttribute("href", "/aif/sets/aif-mock-01");
  // 5つの分野の行は、その分野の練習の第1回と、解説記事へのリンク
  await expect(page.getByTestId("home-domains").getByRole("link", { name: /^分野3：/ })).toHaveAttribute("href", "/aif/sets/aif-p3-01");
  await expect(page.getByTestId("home-articles").getByRole("link")).toHaveCount(4);
  await expect(page.getByRole("link", { name: /解説記事の一覧へ/ })).toHaveAttribute("href", "/aif/articles");
});
