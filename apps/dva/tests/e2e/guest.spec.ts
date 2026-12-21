/*
  ================================================================
  ゲスト（ログインしない人）の通し確認（AWS 認定 CLF・SAA・DVA で共通の中身。試験の値は exam.ts）
  ================================================================
    1. トップ：見出し・特長・出題モードのタブ・分野の一覧が出る。検索に載せない印（noindex）は、
       公開の前（exam.ts の INDEXABLE が false）なら付き、公開したあとは付かない。dev のサイトは公開したあとも、
       ヘッダー（X-Robots-Tag）と robots.txt で検索に載せない
    2. 一覧：模擬試験は3回、練習は4つの分野。第1回だけに「登録なしで解けます」の印
    3. 分野1の練習 第1回をゲストで解いて提出すると、正答率・分野別・解説が出て、「記録に残りません」と出る
       解く前のページ（HTML）には、正解・解説が入っていない（CLAUDE.md のルール1）
    4. 模擬試験の第1回は時間（残り時間）が出る
    5. ゲストが解けない回（第2回）・1問ずつ・マイページは、ログインの案内になる
    6. 知らない回の URL は 404
    7. 次のステップ（G-4。2026-12-06）：3 の結果の画面のいちばん下に、カード（packages/ui/src/NextSteps.tsx）が出る。
       中身は答え方（目安に届いたか）で変わるので、数は「1つ以上」だけ確かめる
    8. 解説記事の一覧（/articles）に記事が並び、トップにも案内が出る。「〜とは？」の記事の最後に「次のステップ」が出る
       （記事を書くまでは「準備中」のページだった。2026-12-21 の DVA-5 で記事を書いた）

  ■ DVA だけの扱い（2026-12-21。docs/spec/25-aws-dva.md）
    サイトを作ったときは、問題がまだない（回が0）。回を開いて解く 2〜4 と 5 の第2回は、回ができるまで飛ばす（exam.ts の HAS_SETS）。
    道（roadmap）の dva が予定（planned）の間は「次のステップ」のカードの中身が変わりうるが、数は「1つ以上」だけ見るので影響しない。*/
import { expect, test } from "@playwright/test";

import { APP_NAME, EXAM, HAS_SETS, INDEXABLE, MOCK_MINUTES } from "./exam";

/**
 * dev（確かめ用）のサイトに向けて流しているか。dev の URL は study-shiken-<アプリ>-dev.… の形
 * （E2E_BASE_URL がないときは、手元の開発サーバー）。dev は公開したあとも検索に載せない。
 */
const IS_DEV_SITE = /-dev\./.test(process.env.E2E_BASE_URL ?? "");
import { answerAllAndSubmit } from "./helpers";

test("トップ：見出し・特長・出題モード・分野が出て、検索に載せるかの印が設定どおり", async ({ page }) => {
  const res = await page.goto("/dva");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(APP_NAME);
  // 回の数は、回を組むまで0（HAS_SETS）。組んだあとは3回
  await expect(page.getByTestId("home-highlights")).toContainText(HAS_SETS ? "模擬試験 全3回" : "模擬試験 全0回");
  await expect(page.getByTestId("home-domains").getByRole("listitem")).toHaveCount(4);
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

test("一覧：模擬試験は3回、練習は4つの分野。第1回だけが登録なしで解ける", async ({ page }) => {
  test.skip(!HAS_SETS, "回がまだない（問題を変換して回を組むまで）");
  await page.goto("/dva/mock");
  const mocks = page.getByTestId("mock-sets").getByRole("listitem");
  await expect(mocks).toHaveCount(3);
  await expect(mocks.nth(0)).toContainText("登録なしで解けます");
  await expect(mocks.nth(1)).toContainText("ログインすると解けます");
  await expect(mocks.nth(0)).toContainText(`65問・${MOCK_MINUTES}分`);
  await page.goto("/dva/practice");
  for (const d of [1, 2, 3, 4]) {
    const items = page.getByTestId(`practice-sets-${d}`).getByRole("listitem");
    await expect(items.first()).toContainText("登録なしで解けます");
  }
});

test("ゲストで分野1の練習 第1回を解くと、採点されて解説が出る（記録には残らない）", async ({ page, request }) => {
  test.skip(!HAS_SETS, "回がまだない（問題を変換して回を組むまで）");
  // 解く前のページ（HTML）に、正解・解説の部品が入っていない（解説は採点のあとにだけ届く）
  const html = await (await request.get(`/dva/sets/${EXAM}-p1-01`)).text();
  expect(html).not.toContain('"choiceNotes"');
  expect(html).not.toContain('"explanation"');

  await page.goto(`/dva/sets/${EXAM}-p1-01`);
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
  // 次のステップ（G-4）：画面のいちばん下に、1つ以上のカード
  const roadmap = page.getByTestId("roadmap-next");
  await expect(roadmap.getByRole("heading", { name: "次のステップ" })).toBeVisible();
  expect(await roadmap.getByTestId("roadmap-next-card").count()).toBeGreaterThan(0);
});

test("解説記事の一覧に記事が並び、トップにも記事への案内が出る（2026-12-21 の DVA-5）", async ({ page }) => {
  await page.goto("/dva/articles");
  await expect(page.getByTestId("article-list").getByRole("listitem").first()).toBeVisible();
  await page.goto("/dva");
  await expect(page.getByTestId("home-articles").getByRole("link").first()).toBeVisible();
});

test("次のステップ（G-4）：「〜とは？」の記事の最後、「関連する記事」の上にカードが出て、その記事そのものはすすめない", async ({ page }) => {
  await page.goto(`/dva/articles/${EXAM}-overview`);
  const roadmap = page.getByTestId("roadmap-next");
  await expect(roadmap.getByRole("heading", { name: "次のステップ" })).toBeVisible();
  const cards = roadmap.getByTestId("roadmap-next-card");
  expect(await cards.count()).toBeGreaterThan(0);
  // 今読んでいる記事へのリンクはない（exclude で外す）
  await expect(roadmap.locator(`a[href$="/articles/${EXAM}-overview"]`)).toHaveCount(0);
  // 「関連する記事」より上にある（ページの中の縦の位置で比べる）
  const roadmapBox = await roadmap.boundingBox();
  const relatedBox = await page.getByRole("heading", { name: "関連する記事" }).boundingBox();
  expect(roadmapBox && relatedBox && roadmapBox.y < relatedBox.y).toBe(true);
});

test("模擬試験の第1回は、残り時間が出る", async ({ page }) => {
  test.skip(!HAS_SETS, "回がまだない（問題を変換して回を組むまで）");
  await page.goto(`/dva/sets/${EXAM}-mock-01`);
  await page.getByRole("button", { name: "模擬試験を始める" }).click();
  await expect(page.getByRole("timer")).toContainText(`残り ${MOCK_MINUTES - 1}:`);
  await expect(page.getByText("問1 / 65")).toBeVisible();
});

test("ゲストが解けない回・1問ずつ・マイページは、ログインの案内になる", async ({ page }) => {
  if (HAS_SETS) {
    await page.goto(`/dva/sets/${EXAM}-mock-02`);
    await expect(page.getByTestId("login-required")).toBeVisible();
  }
  await page.goto("/dva/single");
  await expect(page.getByTestId("single-login")).toBeVisible();
  await page.goto("/dva/mypage");
  await expect(page.getByTestId("mypage-login")).toBeVisible();
});

test("知らない回の URL は 404", async ({ page }) => {
  const res = await page.goto(`/dva/sets/${EXAM}-mock-99`);
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ページが見つかりません");
});

test("robots.txt・sitemap.xml・manifest が出る", async ({ request }) => {
  const robots = await (await request.get("/dva/robots.txt")).text();
  if (IS_DEV_SITE) {
    // dev は、ロボットに読ませない
    expect(robots).toContain("Disallow: /");
  } else if (INDEXABLE) {
    // 公開したあとは、sitemap の場所を知らせる
    expect(robots).toContain(`Sitemap: https://study-shiken.com/dva/sitemap.xml`);
  } else {
    // 公開の前なので、sitemap は知らせない
    expect(robots).not.toContain("Sitemap");
  }
  const sitemap = await (await request.get("/dva/sitemap.xml")).text();
  // 回の開始画面は検索に出さない（noindex, follow）ので、sitemap には載せない（2026-12-13 の SEO の直し）。一覧は載せる
  expect(sitemap).toContain("/mock");
  expect(sitemap).not.toContain("/sets/");
  const manifest = await (await request.get("/dva/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
});
