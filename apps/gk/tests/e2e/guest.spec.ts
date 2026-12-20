/*
  ================================================================
  ゲスト（ログインしない人）の通し確認（G検定。AIB の tests/e2e/guest.spec.ts と同じ中身に、G検定だけの確かめを足した。試験の値は exam.ts）
  ================================================================
    0. 非公式の表示（「このサイトは JDLA とは関係のない…」。開発者の決定 Q2）が、トップとフッターに出る。
       トップの「解説記事」の欄に記事が並ぶ（GK-5。記事と SEO の確かめは articles.spec.ts）
    1. トップ：見出し・特長・出題モードのタブ・分野の一覧が出る。検索に載せない印（noindex）は、
       公開の前（exam.ts の INDEXABLE が false）なら付き、公開したあとは付かない。dev のサイトは公開したあとも、
       ヘッダー（X-Robots-Tag）と robots.txt で検索に載せない
    2. 一覧：模擬試験は2回（2026-12-20 の第2弾から）、練習は10の分野。第1回だけに「登録なしで解けます」の印
    3. 分野1の練習 第1回をゲストで解いて提出すると、正答率・分野別・解説が出て、「記録に残りません」と出る
       解く前のページ（HTML）には、正解・解説が入っていない（CLAUDE.md のルール1）
    4. 模擬試験の第1回は時間（残り時間）が出る
    5. ゲストが解けない回（練習の第2回）・1問ずつ・マイページは、ログインの案内になる
    6. 知らない回の URL は 404
*/
import { expect, test } from "@playwright/test";

import { APP_NAME, ARTICLE_SLUGS, DOMAIN_COUNT, EXAM, INDEXABLE, MOCK_MINUTES, MOCK_SETS, MOCK_TOTAL, SECOND_PRACTICE, SITE_HOST, UNOFFICIAL_NOTE } from "./exam";

/**
 * dev（確かめ用）のサイトに向けて流しているか。dev の URL は study-shiken-<アプリ>-dev.… の形
 * （E2E_BASE_URL がないときは、手元の開発サーバー）。dev は公開したあとも検索に載せない。
 */
const IS_DEV_SITE = /-dev\./.test(process.env.E2E_BASE_URL ?? "");
import { answerAllAndSubmit } from "./helpers";

test("非公式の表示が、トップの「試験のかたち」とフッターに出る。トップから解説記事へ進める", async ({ page }) => {
  await page.goto("/gkentei");
  // トップの本文（main）の「試験のかたち」の欄と、フッター（contentinfo ＝ ページの下の情報の欄）の両方に出る
  // （よくある質問の答えにも同じ文があるので、欄〈見出しの id が home-exam の section〉で絞る）
  await expect(page.locator('section[aria-labelledby="home-exam"]')).toContainText(UNOFFICIAL_NOTE);
  await expect(page.getByRole("contentinfo")).toContainText(UNOFFICIAL_NOTE);
  // 公式のページへのリンクは JDLA のサイト（別のタブで開く）
  await expect(page.getByRole("link", { name: "JDLA の公式ページ（G検定）" })).toHaveAttribute("href", "https://www.jdla.org/certificate/general/");
  // トップの「解説記事」の欄に、記事（GK-5 の6本）が並ぶ。中身の確かめは articles.spec.ts
  await expect(page.getByTestId("home-articles").getByRole("listitem")).toHaveCount(ARTICLE_SLUGS.length);
});

test("トップ：見出し・特長・出題モード・分野が出て、検索に載せるかの印が設定どおり", async ({ page }) => {
  const res = await page.goto("/gkentei");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(APP_NAME);
  await expect(page.getByTestId("home-highlights")).toContainText(`模擬試験 全${MOCK_SETS}回`);
  await expect(page.getByTestId("home-domains").getByRole("listitem")).toHaveCount(DOMAIN_COUNT);
  if (INDEXABLE) {
    // 公開したあと：ページの中の印はない（dev でも同じ。dev はヘッダーで止める）
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  } else {
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
  if (!INDEXABLE || IS_DEV_SITE) {
    expect(res?.headers()["x-robots-tag"]).toContain("noindex");
  } else {
    expect(res?.headers()["x-robots-tag"] ?? "").not.toContain("noindex");
  }
  // タブで「分野別の練習」に切り替えられる
  await page.getByRole("tab", { name: "分野別の練習" }).click();
  await expect(page.getByTestId("home-mode-practice")).toBeVisible();
});

test("一覧：模擬試験は2回、練習は10の分野。第1回だけが登録なしで解ける", async ({ page }) => {
  await page.goto("/gkentei/mock");
  const mocks = page.getByTestId("mock-sets").getByRole("listitem");
  await expect(mocks).toHaveCount(MOCK_SETS);
  await expect(mocks.nth(0)).toContainText("登録なしで解けます");
  await expect(mocks.nth(0)).toContainText(`${MOCK_TOTAL}問・${MOCK_MINUTES}分`);
  await page.goto("/gkentei/practice");
  for (let d = 1; d <= DOMAIN_COUNT; d++) {
    const items = page.getByTestId(`practice-sets-${d}`).getByRole("listitem");
    await expect(items.first()).toContainText("登録なしで解けます");
  }
  // 第2回がある分野では、第2回は「ログインすると解けます」
  await expect(page.getByTestId(`practice-sets-${SECOND_PRACTICE.a.domain}`).getByRole("listitem").nth(1)).toContainText("ログインすると解けます");
});

test("ゲストで分野1の練習 第1回を解くと、採点されて解説が出る（記録には残らない）", async ({ page, request }) => {
  // 解く前のページ（HTML）に、正解・解説の部品が入っていない（解説は採点のあとにだけ届く）
  const html = await (await request.get(`/gkentei/sets/${EXAM}-p1-01`)).text();
  expect(html).not.toContain('"choiceNotes"');
  expect(html).not.toContain('"explanation"');

  await page.goto(`/gkentei/sets/${EXAM}-p1-01`);
  await expect(page.getByTestId("record-note")).toContainText("記録に残りません");
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  // 練習は時間の制限がないので、残り時間は出ない
  await expect(page.getByRole("timer")).toHaveCount(0);
  await answerAllAndSubmit(page, 10);
  await expect(page.getByTestId("score-rate")).toHaveText(/^\d+%$/);
  await expect(page.getByTestId("save-note")).toContainText("記録に残りません");
  await expect(page.getByText("このサイトの目安").first()).toBeVisible();
  // 解説の欄（分類・正解・解説）が、問題の数だけある
  await expect(page.getByTestId("answer-sections")).toHaveCount(10);
});

test("模擬試験の第1回は、残り時間が出る", async ({ page }) => {
  await page.goto(`/gkentei/sets/${EXAM}-mock-01`);
  await page.getByRole("button", { name: "模擬試験を始める" }).click();
  await expect(page.getByRole("timer")).toContainText(`残り ${MOCK_MINUTES - 1}:`);
  await expect(page.getByText(`問1 / ${MOCK_TOTAL}`)).toBeVisible();
});

test("ゲストが解けない回・1問ずつ・マイページは、ログインの案内になる", async ({ page }) => {
  // 模擬試験の第2回はまだない（第2弾の GK-7 で組む）ので、練習の第2回で確かめる
  await page.goto(`/gkentei/sets/${SECOND_PRACTICE.a.id}`);
  await expect(page.getByTestId("login-required")).toBeVisible();
  await page.goto("/gkentei/single");
  await expect(page.getByTestId("single-login")).toBeVisible();
  await page.goto("/gkentei/mypage");
  await expect(page.getByTestId("mypage-login")).toBeVisible();
});

test("知らない回の URL は 404", async ({ page }) => {
  const res = await page.goto(`/gkentei/sets/${EXAM}-mock-99`);
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ページが見つかりません");
});

test("robots.txt・sitemap.xml・manifest が出る", async ({ request }) => {
  const robots = await (await request.get("/gkentei/robots.txt")).text();
  if (IS_DEV_SITE) {
    // dev は、ロボットに読ませない
    expect(robots).toContain("Disallow: /");
  } else if (INDEXABLE) {
    // 公開したあとは、sitemap の場所を知らせる
    expect(robots).toContain(`Sitemap: https://${SITE_HOST}/sitemap.xml`);
  } else {
    // 公開の前なので、sitemap は知らせない
    expect(robots).not.toContain("Sitemap");
  }
  const sitemap = await (await request.get("/gkentei/sitemap.xml")).text();
  // 回の開始画面は検索に出さない（noindex, follow）ので、sitemap には載せない（2026-12-13 の SEO の直し）。一覧は載せる
  expect(sitemap).toContain("/mock");
  expect(sitemap).not.toContain("/sets/");
  const manifest = await (await request.get("/gkentei/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
});
