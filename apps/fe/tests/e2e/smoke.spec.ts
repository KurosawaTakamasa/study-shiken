/*
  いちばん基本の通し確認：トップページが開けること。
  画面を作り始める M0.5 以降で、問題の表示や解答の流れのテストをここに増やします。
*/
import { expect, test } from "@playwright/test";

import setsJson from "../../content/sets/sets.json";

import { expectedPortalOrigin } from "./helpers/portal-origin";

// 入口のサイトの URL（フッターのリンク先）。当てる画面（手元・dev・本番）で変わる（helpers/portal-origin.ts）
const PORTAL = expectedPortalOrigin();

test("トップページが開ける", async ({ page }) => {
  // async / await ＝ 時間のかかる処理（ページの読み込みなど）が終わるのを待ってから次へ進む書き方
  const response = await page.goto("/fe");
  expect(response?.ok()).toBe(true);
  await expect(page.locator("body")).toBeVisible();
});

/*
  開発用の問題プレビュー（/preview）は、本番のビルドでは 404 になる（正解・解説がまとめて見えてしまうため）。
  手元の開発サーバーでは表示するので、公開された画面（E2E_BASE_URL。Cloudflare の dev・本番）に当てるときだけ確かめる。
*/
test("公開された画面では、開発用の問題プレビュー（/preview）が 404 になる", async ({ page }) => {
  test.skip(!process.env.E2E_BASE_URL, "手元の開発サーバーでは表示するため");
  const response = await page.goto("/fe/preview");
  expect(response?.status()).toBe(404);
});

/*
  2026-11-16 に有料プランをやめたので、「特定商取引法に基づく表記」（お金を受け取るサイトに必要な表示）の
  ページはなくしました。フッターの法務ページは、利用規約とプライバシーポリシーの2つです。
*/
/*
  2026-11-29 から、規約とポリシーはすべてのサイトで共通の文書として、入口のサイト（study-shiken.com）にあります。
  中身の確認は入口のテスト（apps/portal/tests/e2e/portal.spec.ts）で行い、ここではリンク先だけを確かめます
  （手元の開発サーバーから本物の入口のサイトへは移らない）。
*/
test("フッターに、入口のサイト（試験を選ぶ）と、入口の利用規約・プライバシーポリシーへのリンクがある", async ({ page }) => {
  await page.goto("/fe");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByTestId("portal-link")).toHaveAttribute("href", PORTAL);
  await expect(footer.getByRole("link", { name: "利用規約" })).toHaveAttribute("href", `${PORTAL}/legal/terms`);
  await expect(footer.getByRole("link", { name: "プライバシーポリシー" })).toHaveAttribute(
    "href",
    `${PORTAL}/legal/privacy`,
  );
});

test("今までの規約・ポリシーの URL（/legal/…）は、入口のサイトのページへ恒久的に転送される", async ({ request }) => {
  for (const name of ["terms", "privacy"]) {
    // maxRedirects: 0 ＝ 転送先へは移らず、転送の返事そのものを確かめる
    const res = await request.get(`/fe/legal/${name}`, { maxRedirects: 0 });
    expect(res.status()).toBe(308);
    expect(res.headers()["location"]).toBe(`https://study-shiken.com/legal/${name}`);
  }
});

/*
  模擬試験・練習の一覧、セットの開始画面、擬似言語を動かすページ、今日の1問の一覧から、
  個々の解説記事（/articles/<名前>）へ直接リンクしていること（2026-11-21 の SEO の更新：内部リンク）。
  フッターにも「科目Bの解説記事」（一覧 /articles）へのリンクがあるので、フッターではなく
  ページの本文（main）の中を調べます。
  modes.spec.ts ではなくここに書くのは、あちらはテスト用の利用者（手元の API）が要り、これはゲストのままで確かめられるためです。
*/
test("模擬試験・練習・セットの開始画面・擬似言語・今日の1問の一覧の本文に、解説記事へのリンクがある", async ({ page }) => {
  for (const path of ["/mock", "/practice", "/sets/mock-01", "/playground", "/q"]) {
    await page.goto(`/fe${path}`); // 住所の頭 /fe を付けて開く（2026-12-21）
    // href^="/articles/" ＝ 行き先が「/articles/」で始まるリンク（一覧 /articles ではなく、個々の記事）
    const links = page.getByRole("main").locator('a[href^="/fe/articles/"]');
    await expect(links.first(), path).toBeVisible();
    // 開くと記事が出る（リンク切れでない）ことも、1本目で確かめる
    const href = await links.first().getAttribute("href");
    const response = await page.request.get(href ?? "");
    expect([path, href, response.ok()]).toEqual([path, href, true]);
  }
});

/*
  セットの開始画面は検索に出さず、模擬試験・練習の一覧を検索に出す（2026-11-21 の SEO の更新。開発者の決定）。
    - /sets/<セットID> には noindex, follow（中のリンクはたどってよい）が付き、sitemap.xml に載らない
    - /mock・/practice には noindex がなく、sitemap.xml に載る
    - /mock・/practice には、各回のカードにその回の内訳（分野と難易度ごとの問題数）と、「選び方」の説明がある
  セットの数は sets.json から数えるので、回が増えてもこのテストは直さずに済みます。
  modes.spec.ts ではなくここに書くのは、ゲストのままで確かめられるためです（あちらはテスト用の利用者が要る）。
*/
test("セットの開始画面は noindex で sitemap.xml になく、模擬試験・練習の一覧は検索に出す（SEO）", async ({ request }) => {
  const robotsMeta = async (path: string) => {
    const html = await (await request.get(`/fe${path}`)).text(); // 住所の頭 /fe を付けて開く（2026-12-21）
    return html.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? null;
  };
  expect(await robotsMeta("/sets/mock-01")).toBe("noindex, follow");
  expect(await robotsMeta("/sets/practice-01")).toBe("noindex, follow");
  expect(await robotsMeta("/mock")).toBeNull();
  expect(await robotsMeta("/practice")).toBeNull();

  const xml = await (await request.get("/fe/sitemap.xml")).text();
  expect(xml).not.toContain("/sets/");
  expect(xml).toMatch(/\/mock<\/loc>/);
  expect(xml).toMatch(/\/practice<\/loc>/);
});

test("模擬試験・練習の一覧に、各回の内訳と選び方の説明がある", async ({ page }) => {
  for (const mode of ["mock", "practice"] as const) {
    const count = setsJson.sets.filter((s) => s.mode === mode).length;
    await page.goto(`/fe/${mode}`);
    // どの回のカードにも、内訳の文（「難易度は基礎◯問・…」）がある
    const features = page.getByTestId("set-feature");
    await expect(features).toHaveCount(count);
    await expect(features.first()).toContainText(/分野は.+問/);
    await expect(features.first()).toContainText(/難易度は.*\d+問/);
    // 一覧の下に「選び方」（どの回から・違い・時間）がある
    const guide = page.getByRole("region", { name: "選び方" });
    await expect(guide).toContainText("どの回から始めるとよいか");
    await expect(guide).toContainText("模擬試験と練習の違い");
    await expect(guide).toContainText(`全${count}回`);
  }
});

/*
  2026-11-27 の使いやすさの改善 B：模擬試験の一覧で、まだ解いていない最初の回を「次に解く回」として目立たせる。
  ゲストの前回の結果は localStorage（guest-storage.ts の "kamokub:last-result:<セットID>"）に残るので、
  第1・2・4回を解いたことにして開き、抜けている第3回（最後に解いた回の次の第5回ではない）が選ばれることを確かめる。
*/
test("模擬試験の一覧：まだ解いていない最初の回を「次に解く回」として目立たせ、上にその回へのボタンを出す", async ({
  page,
}) => {
  await page.goto("/fe/mock");
  // まだ1回も解いていないときは第1回に印が付き、ボタンは出さない（第1回はいちばん上にあるため）
  await expect(page.locator('[data-next="true"]')).toHaveAttribute("data-set-id", "mock-01");
  await expect(page.getByTestId("next-set-jump")).toHaveCount(0);

  await page.evaluate(() => {
    const r = JSON.stringify({ correctCount: 12, total: 20, score: 640, date: new Date().toISOString() });
    for (const id of ["mock-01", "mock-02", "mock-04"]) localStorage.setItem(`kamokub:last-result:${id}`, r);
  });
  await page.reload();

  const next = page.locator('[data-next="true"]');
  await expect(next).toHaveAttribute("data-set-id", "mock-03");
  await expect(next.getByTestId("next-badge")).toHaveText("▶ 次に解く回");
  // 印が付くのは1つだけ
  await expect(page.getByTestId("next-badge")).toHaveCount(1);

  const jump = page.getByTestId("next-set-jump").getByRole("link");
  await expect(jump).toHaveText("▶ 次は模擬試験 第3回");
  await jump.click();
  await expect(page).toHaveURL(/\/sets\/mock-03$/);
});

/*
  2026-11-27 の使いやすさの改善 B：スマホ幅（375px）のヘッダーで、ボタンがロゴと同じ段に並ぶ。
  2026-11-29 のスマホのデザインで、スマホのヘッダーは「ロゴ」と「メニュー」ボタンの1段になった（MobileMenu.tsx）。
  ボタンの上の端がロゴの下の端より上にあれば、同じ段に並んでいる。メニューの開け閉めは mobile-menu.spec.ts で確かめる。
*/
test("スマホ幅（375px）のヘッダーで、メニューのボタンがロゴと同じ段に並ぶ", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/fe/mock");
  const header = page.getByRole("banner");
  const logo = await header.getByRole("link", { name: /スタディしけん/ }).boundingBox();
  const menu = await header.getByRole("button", { name: "メニュー" }).boundingBox();
  expect(logo && menu).toBeTruthy();
  expect(menu!.y).toBeLessThan(logo!.y + logo!.height);
  // 横にはみ出さない
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

/*
  2026-11-27 の使いやすさの改善 C：トップのいちばん上のボタンは「まだ解いていない最初の模擬試験の回」。
  ゲストの前回の結果（localStorage）に第1回を入れて開き直すと、「模擬試験 第2回を解く」に変わる。
  「登録なしで解ける」の案内は、ボタンのすぐ上の札の1か所だけ（2026-12-06 に、ボタンの下の「会員登録をしなくても…」の文は消した）。
*/
test("トップのいちばん上のボタンが、まだ解いていない最初の模擬試験の回になる", async ({ page }) => {
  await page.goto("/fe");
  await expect(page.getByTestId("next-mock-button")).toHaveText("模擬試験 第1回を解く");
  await expect(page.getByTestId("home-facts")).toContainText("登録なしで解ける");
  // 「対応」の札（2026-12-06 H-2）：ヒーローの札と、「科目Bの試験の概要」の節の注・確認日・出典（IPA の公式のページ）
  await expect(page.getByTestId("coverage-chip")).toHaveText("科目B（20問・100分）の今の形式");
  await expect(page.getByTestId("coverage-note")).toContainText("試験要綱 Ver.5.6");
  await expect(page.getByTestId("coverage-note").getByRole("link").first()).toHaveAttribute("href", /^https:\/\/www\.ipa\.go\.jp\//);
  await expect(page.getByText("会員登録をしなくても、すぐに解き始められます。")).toHaveCount(0);
  // あなたの欄（ゲストの形）でも、「登録しなくても」の案内はくり返さない
  await expect(page.getByTestId("home-guest")).toBeVisible();
  await expect(page.getByTestId("home-guest")).not.toContainText("登録しなくても");
  await expect(page.getByTestId("home-guest")).not.toContainText("登録せず");

  await page.evaluate(() => {
    const r = JSON.stringify({ correctCount: 12, total: 20, score: 640, date: new Date().toISOString() });
    localStorage.setItem("kamokub:last-result:mock-01", r);
  });
  await page.reload();
  const button = page.getByTestId("next-mock-button");
  await expect(button).toHaveText("模擬試験 第2回を解く");
  await expect(button).toHaveAttribute("href", "/fe/sets/mock-02");
});

/*
  2026-11-28 の SEO 改善：publicPage がページ固有の og:title・og:url と、パンくず（BreadcrumbList）を出すことを確かめる。
*/
test("主要公開ページ（/mock・/practice・/single・/playground・/articles）にページ固有の OGP とパンくずがある", async ({
  page,
}) => {
  for (const [path, expectedTitle] of [
    ["/mock", "科目B 模擬試験（20問・100分）"],
    ["/practice", "科目B 練習問題（5問・時間制限なし）"],
    ["/single", "科目B 分野別の練習問題（1問ずつ・解説つき）"],
    ["/playground", "擬似言語をオンラインで実行（科目B・トレース表つき）"],
    ["/articles", "科目Bの解説記事"],
  ]) {
    await page.goto(`/fe${path}`); // 住所の頭 /fe を付けて開く（2026-12-21）
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", expectedTitle);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", new RegExp(`${path}$`));
    await expect(page.getByRole("navigation", { name: "パンくず" })).toBeVisible();
    const types = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) => scripts.map((s) => JSON.parse(s.textContent ?? "{}")["@type"]));
    expect(types).toContain("BreadcrumbList");
  }
});

/*
  トップの「3つの出題モード」のタブ（2026-12-01 UI の見直し。packages/ui/src/Tabs.tsx）。
  3つのタブを切り替えられ、選んでいないパネルの中身も HTML に入っている（検索エンジンが読めるように）。
  見出し（h2「3つの出題モード」）は今までどおり残っている。
*/
test("トップの出題モードは、模擬試験・練習・1問ずつのタブで切り替えられる", async ({ page }) => {
  await page.goto("/fe");
  await expect(page.getByRole("heading", { level: 2, name: "3つの出題モード" })).toBeVisible();
  const tabs = page.getByRole("tablist", { name: "出題の入口" });
  await expect(tabs.getByRole("tab")).toHaveText(["模擬試験", "練習", "1問ずつ"]);
  // はじめは模擬試験のパネル。回のリンクと、一覧への大きなボタンがある
  const mockPanel = page.locator('[data-tabpanel="mock"]');
  await expect(mockPanel.getByRole("link", { name: "模擬試験 第1回" })).toHaveAttribute("href", "/fe/sets/mock-01");
  await expect(page.getByTestId("home-mode-mock")).toHaveAttribute("href", "/fe/mock");
  // 選んでいないパネルも HTML には入っている（hidden で隠しているだけ）
  await expect(page.getByTestId("home-mode-single")).toBeAttached();
  await expect(page.getByTestId("home-mode-single")).toBeHidden();

  await tabs.getByRole("tab", { name: "練習" }).click();
  await expect(page.locator('[data-tabpanel="practice"]').getByRole("link", { name: "練習 第1回" })).toHaveAttribute(
    "href",
    "/fe/sets/practice-01",
  );

  // キーボードの → で次のタブへ移る。1問ずつのパネルには、分野を選んだ状態で開くリンクがある
  await tabs.getByRole("tab", { name: "練習" }).press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "1問ずつ" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("link", { name: "配列の問題" })).toHaveAttribute("href", "/fe/single?sub=array");
  await expect(page.getByTestId("home-mode-single")).toHaveAttribute("href", "/fe/single");
});
