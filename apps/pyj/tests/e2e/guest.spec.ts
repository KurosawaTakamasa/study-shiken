/*
  ================================================================
  ゲスト（ログインしない人）の通し確認（Python 3 実践試験。G検定・AIB の tests/e2e/guest.spec.ts と同じ中身に、
  Python の試験だけの確かめを足した。試験の値は exam.ts）
  ================================================================
    0. 非公式の表示（「このサイトは Pythonエンジニア育成推進協会とは関係のない…」）が、トップとフッターに出る。
       トップの「解説記事」の欄に記事が並ぶ（PY-5。記事と SEO の確かめは articles.spec.ts）
    1. トップ：見出し・特長・出題モードのタブ・分野の一覧が出る。検索に載せない印（noindex）は、
       公開の前（exam.ts の INDEXABLE が false）なら付き、公開したあとは付かない。dev のサイトは公開したあとも、
       ヘッダー（X-Robots-Tag）と robots.txt で検索に載せない
    2. 一覧：模擬試験は4回（2026-12-20 の第2弾から）、練習は15の分野。第1回だけに「登録なしで解けます」の印
    3. 分野1の練習 第1回をゲストで解いて提出すると、正答率・分野別・解説が出て、「記録に残りません」と出る
       解く前のページ（HTML）には、正解・解説が入っていない（CLAUDE.md のルール1）
       （PY-4）選択肢がコードの問題は、解く画面・結果の画面とも選択肢が等幅の <code> で出る。
       解説の中のコード（`…`）は等幅の <code> で出て、バッククォートの文字は画面に出ない
    4. 模擬試験の第1回は時間（残り時間）が出る。CBT の道具（線を引く・メモ）が出る（決定 Q6）
    5. ゲストが解けない回（練習の第2回・模擬試験の第2回）・1問ずつ・マイページは、ログインの案内になる
    6. 知らない回の URL は 404
*/
import { expect, test } from "@playwright/test";

import {
  APP_NAME,
  ARTICLE_SLUGS,
  DOMAIN_COUNT,
  EXAM,
  INDEXABLE,
  MOCK_MINUTES,
  MOCK_SETS,
  MOCK_TOTAL,
  OFFICIAL_URL,
  SECOND_MOCK,
  SECOND_PRACTICE,
  SITE_HOST,
  UNOFFICIAL_NOTE,
} from "./exam";

/**
 * dev（確かめ用）のサイトに向けて流しているか。dev の URL は study-shiken-<アプリ>-dev.… の形
 * （E2E_BASE_URL がないときは、手元の開発サーバー）。dev は公開したあとも検索に載せない。
 */
const IS_DEV_SITE = /-dev\./.test(process.env.E2E_BASE_URL ?? "");
import { answerAllAndSubmit } from "./helpers";

test("非公式の表示が、トップの「試験のかたち」とフッターに出る。トップから解説記事へ進める", async ({ page }) => {
  await page.goto("/python-jissen");
  // トップの本文（main）の「試験のかたち」の欄と、フッター（contentinfo ＝ ページの下の情報の欄）の両方に出る
  // （よくある質問の答えにも同じ文があるので、欄〈見出しの id が home-exam の section〉で絞る）
  await expect(page.locator('section[aria-labelledby="home-exam"]')).toContainText(UNOFFICIAL_NOTE);
  await expect(page.getByRole("contentinfo")).toContainText(UNOFFICIAL_NOTE);
  // 公式のページへのリンクは Pythonエンジニア育成推進協会のサイト（別のタブで開く）
  await expect(page.getByRole("link", { name: "Pythonエンジニア育成推進協会の公式ページ（実践試験）" })).toHaveAttribute("href", OFFICIAL_URL);
  // トップの「解説記事」の欄に、記事（PY-5 の5本）が並ぶ。中身の確かめは articles.spec.ts
  await expect(page.getByTestId("home-articles").getByRole("listitem")).toHaveCount(ARTICLE_SLUGS.length);
});

test("トップ：見出し・特長・出題モード・分野が出て、検索に載せるかの印が設定どおり", async ({ page }) => {
  const res = await page.goto("/python-jissen");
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

test("一覧：模擬試験は4回、練習は15の分野。第1回だけが登録なしで解ける", async ({ page }) => {
  await page.goto("/python-jissen/mock");
  const mocks = page.getByTestId("mock-sets").getByRole("listitem");
  await expect(mocks).toHaveCount(MOCK_SETS);
  await expect(mocks.nth(0)).toContainText("登録なしで解けます");
  await expect(mocks.nth(0)).toContainText(`${MOCK_TOTAL}問・${MOCK_MINUTES}分`);
  await page.goto("/python-jissen/practice");
  for (let d = 1; d <= DOMAIN_COUNT; d++) {
    const items = page.getByTestId(`practice-sets-${d}`).getByRole("listitem");
    await expect(items.first()).toContainText("登録なしで解けます");
  }
  // 第2回がある分野では、第2回は「ログインすると解けます」
  await expect(page.getByTestId(`practice-sets-${SECOND_PRACTICE.domain}`).getByRole("listitem").nth(1)).toContainText("ログインすると解けます");
  // 模擬試験の第2回も「ログインすると解けます」
  await page.goto("/python-jissen/mock");
  await expect(page.getByTestId("mock-sets").getByRole("listitem").nth(1)).toContainText("ログインすると解けます");
});

test("ゲストで分野1の練習 第1回を解くと、採点されて解説が出る（記録には残らない）", async ({ page, request }) => {
  // 解く前のページ（HTML）に、正解・解説の部品が入っていない（解説は採点のあとにだけ届く）
  const html = await (await request.get(`/python-jissen/sets/${EXAM}-p1-01`)).text();
  expect(html).not.toContain('"choiceNotes"');
  expect(html).not.toContain('"explanation"');

  await page.goto(`/python-jissen/sets/${EXAM}-p1-01`);
  await expect(page.getByTestId("record-note")).toContainText("記録に残りません");
  await page.getByRole("button", { name: "練習を始める" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
  // 練習は時間の制限がないので、残り時間は出ない
  await expect(page.getByRole("timer")).toHaveCount(0);
  // 第1問（pyj-0027）は選択肢がコードの問題：4つの選択肢が、等幅の <code> で出る（PY-4）
  const choiceCodes = page.getByTestId("question").locator("[data-code-choice]");
  await expect(choiceCodes).toHaveCount(4);
  expect(await choiceCodes.first().evaluate((e) => e.tagName)).toBe("CODE");
  expect(await choiceCodes.first().evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/mono/i);
  await answerAllAndSubmit(page, 10);
  await expect(page.getByTestId("score-rate")).toHaveText(/^\d+%$/);
  await expect(page.getByTestId("save-note")).toContainText("記録に残りません");
  await expect(page.getByText("このサイトの目安").first()).toBeVisible();
  // 解説の欄（分類・正解・解説）が、問題の数だけある
  await expect(page.getByTestId("answer-sections")).toHaveCount(10);
  // 結果の画面でも、選択肢がコードの問題（10問のうち5問）は、選択肢が等幅の <code> で出る
  await expect(page.getByTestId("result").locator("[data-code-choice]").first()).toBeVisible();
  // 解説の中のコード（`…`）は <code> で出て、バッククォートの文字は画面に出ない
  const result = page.getByTestId("result");
  await expect(result.locator("[data-inline-code]").first()).toBeAttached();
  expect(await result.innerText()).not.toContain("`");
});

test("模擬試験の第1回は、残り時間と CBT の道具が出る", async ({ page }) => {
  await page.goto(`/python-jissen/sets/${EXAM}-mock-01`);
  await page.getByRole("button", { name: "模擬試験を始める" }).click();
  await expect(page.getByRole("timer")).toContainText(`残り ${MOCK_MINUTES - 1}:`);
  await expect(page.getByText(`問1 / ${MOCK_TOTAL}`)).toBeVisible();
  // 本番の CBT に近い道具（決定 Q6。packages/cert-ui の CBT_TOOL_EXAMS に pyj）
  await expect(page.getByTestId("cbt-toolbar")).toBeVisible();
});

test("ゲストが解けない回・1問ずつ・マイページは、ログインの案内になる", async ({ page }) => {
  await page.goto(`/python-jissen/sets/${SECOND_PRACTICE.id}`);
  await expect(page.getByTestId("login-required")).toBeVisible();
  await page.goto(`/python-jissen/sets/${SECOND_MOCK.id}`);
  await expect(page.getByTestId("login-required")).toBeVisible();
  await page.goto("/python-jissen/single");
  await expect(page.getByTestId("single-login")).toBeVisible();
  await page.goto("/python-jissen/mypage");
  await expect(page.getByTestId("mypage-login")).toBeVisible();
});

test("知らない回の URL は 404", async ({ page }) => {
  const res = await page.goto(`/python-jissen/sets/${EXAM}-mock-99`);
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ページが見つかりません");
});

test("robots.txt・sitemap.xml・manifest が出る", async ({ request }) => {
  const robots = await (await request.get("/python-jissen/robots.txt")).text();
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
  const sitemap = await (await request.get("/python-jissen/sitemap.xml")).text();
  // 回の開始画面は検索に出さない（noindex, follow）ので、sitemap には載せない（2026-12-13 の SEO の直し）。一覧は載せる
  expect(sitemap).toContain("/mock");
  expect(sitemap).not.toContain("/sets/");
  const manifest = await (await request.get("/python-jissen/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
});
