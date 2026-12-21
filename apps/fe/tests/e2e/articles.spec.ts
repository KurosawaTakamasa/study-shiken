/*
  ================================================================
  解説記事（/articles）の確認
  ================================================================
  検索から来た人が記事を読み、このサイトの模擬試験へ進めることを確かめます。
    1. 記事の一覧に記事が並び、題名を押すと記事のページが開く
    2. 記事のページに、題名（h1）・目次・出典があり、検索エンジン向けの設定
       （正規の URL と、構造化データの Article・BreadcrumbList）が入っている
    3. 記事の中の案内のボタンから、無料の模擬試験 第1回の開始画面へ進める
    4. sitemap.xml に記事の URL が載っている
    5. トップページとフッターから、記事へ行ける
    7. 運営者のページ（/about）に肩書きがあり、名前は出ない。記事の末尾の「この記事を書いた人」と構造化データの著者（2026-11-23）
    6. 記事の最後に、配信した「今日の1問」へのリンクが並び、押すと問題ページが開く（2026-11-18 の SEO の更新：内部リンク）。
       記事に分野を書いてあれば、その分野の問題が並ぶ（まだ配信していなければ、分野を問わず新しいもの）。説明の文に出る分野も、並んだ問題の分野と合う
    8. 記事の最後の「関連する記事」と「ほかの記事」（2026-11-25 の SEO の更新）。関連する記事を押すと、その記事が開く

  ゲストのままで確かめられるので、テスト用の利用者は使いません。
*/
import { expect, test } from "@playwright/test";

import queueJson from "../../content/sns/queue.json";
import { AUTHOR_TITLE, OPERATOR_NAME } from "../../shared/brand";
import { jstDate } from "../../shared/date";
import { deliveredSnsItems, isPostableStatus, snsQueueSchema } from "../../shared/sns";
import { SNS_BODIES } from "../../shared/sns-bodies";
import { SUB_CATEGORY_LABELS } from "../../shared/types/question";
import { ARTICLES } from "../../src/lib/articles";

// 配信した問題（今日の分まで）の ID。公開された画面に当てるときは、確認済み（reviewed）の問題だけ
const isRemote = Boolean(process.env.E2E_BASE_URL);
const visible = (id: string) => !isRemote || isPostableStatus(SNS_BODIES.find((b) => b.id === id)?.status);
const queue = snsQueueSchema.parse(queueJson);
const deliveredIds = deliveredSnsItems(queue, jstDate(new Date()))
  .map((q) => q.questionId)
  .filter(visible);
// まだ配信していない問題（念のため2日以上先のもの。テストの途中で日付が変わっても、配信済みにならないように）
const dayAfterTomorrow = jstDate(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000));
const futureId = queue.find((q) => q.date > dayAfterTomorrow && visible(q.questionId))?.questionId;

test("記事の一覧から記事を開き、案内のボタンで模擬試験の開始画面へ進める", async ({ page }) => {
  await page.goto("/fe/articles");
  await expect(page.getByRole("heading", { level: 1, name: "科目Bの解説記事" })).toBeVisible();

  // 一覧には、src/lib/articles.ts の記事がすべて並ぶ
  for (const a of ARTICLES) {
    await expect(page.getByRole("main").getByRole("link", { name: a.title })).toBeVisible();
  }

  const first = ARTICLES[0];
  await page.getByRole("main").getByRole("link", { name: first.title }).click();
  await expect(page).toHaveURL(`/fe/articles/${first.slug}`);
  await expect(page.getByRole("heading", { level: 1, name: first.title })).toBeVisible();

  await page.getByRole("link", { name: "模擬試験 第1回を解く（無料）" }).click();
  await expect(page).toHaveURL("/fe/sets/mock-01");
});

for (const a of ARTICLES) {
  test(`記事 ${a.slug}：目次・出典・正規の URL・構造化データがある`, async ({ page }) => {
    await page.goto(`/fe/articles/${a.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: a.title })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "目次" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "出典" })).toBeVisible();

    // 目次のリンクは、どれもページの中にある章（その id の要素）を指している
    const tocLinks = page.getByRole("navigation", { name: "目次" }).getByRole("link");
    const hrefs = await tocLinks.evaluateAll((links) => links.map((l) => l.getAttribute("href") ?? ""));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      await expect(page.locator(href)).toHaveCount(1);
    }

    // 正規の URL（canonical）は、この記事の URL（ドメインは本番のもの）
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/articles/${a.slug}$`));

    // 構造化データ（JSON-LD）に、Article と BreadcrumbList が1つずつある
    const types = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) => scripts.map((s) => JSON.parse(s.textContent ?? "{}")["@type"]));
    expect(types.filter((t) => t === "Article")).toHaveLength(1);
    expect(types.filter((t) => t === "BreadcrumbList")).toHaveLength(1);

    // 書き手（2026-11-23）：本文の末尾に肩書きと運営者のページへのリンク、構造化データの著者は Person（名前は出さず肩書き）
    const author = page.locator("section", { has: page.getByRole("heading", { name: "この記事を書いた人" }) });
    await expect(author).toContainText(AUTHOR_TITLE);
    await expect(author.getByRole("link", { name: "運営者について" })).toHaveAttribute("href", "/fe/about");
    const articleLd = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) => scripts.map((s) => JSON.parse(s.textContent ?? "{}")).find((d) => d["@type"] === "Article"));
    expect(articleLd.author).toMatchObject({ "@type": "Person", jobTitle: AUTHOR_TITLE });
    expect(articleLd.author.name).not.toContain(OPERATOR_NAME);

    // 検索に出すページなので、noindex は付いていない
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  });
}

for (const slug of ["kamoku-b-passing-score", "kamoku-b-past-questions", "kamoku-b-study-time", "kamoku-b-cbt-suspension"]) {
  test(`記事 ${slug}：FAQPage 構造化データ（mainEntity）が画面の質問とそろっている`, async ({ page }) => {
    await page.goto(`/fe/articles/${slug}`);
    const faqLd = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) => scripts.map((s) => JSON.parse(s.textContent ?? "{}")).find((d) => d["@type"] === "FAQPage"));
    expect(faqLd).toBeDefined();
    expect(Array.isArray(faqLd.mainEntity)).toBe(true);
    expect(faqLd.mainEntity.length).toBeGreaterThanOrEqual(4);
    for (const q of faqLd.mainEntity) {
      expect(q["@type"]).toBe("Question");
      await expect(page.getByRole("heading", { level: 3, name: q.name })).toBeVisible();
    }
  });
}

/*
  運営者のページ（2026-11-23 の SEO の更新）。肩書きだけを出し、名前は出さない（開発者の決定）。
  フッターから行け、sitemap.xml にも載る。
*/
test("運営者のページ：肩書きがあり、名前は出ず、フッターと sitemap.xml から行ける", async ({ page, request }) => {
  await page.goto("/fe");
  await page.getByRole("contentinfo").getByRole("link", { name: "運営者について" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1, name: "運営者について" })).toBeVisible();
  // getByRole は見えている要素だけを探す（Next.js 16 は、移る前のページを見えない形で残すため。daily.spec.ts と同じ）
  await expect(page.getByRole("main")).toContainText(AUTHOR_TITLE);
  await expect(page.getByRole("main")).not.toContainText(OPERATOR_NAME);
  const types = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((scripts) => scripts.map((s) => JSON.parse(s.textContent ?? "{}")["@type"]));
  expect(types).toContain("AboutPage");
  expect(await (await request.get("/fe/sitemap.xml")).text()).toContain("/about</loc>");
});

test("sitemap.xml に、記事の一覧と各記事の URL が載っている", async ({ request }) => {
  const res = await request.get("/fe/sitemap.xml");
  expect(res.ok()).toBe(true);
  const xml = await res.text();
  expect(xml).toContain("/articles</loc>");
  for (const a of ARTICLES) {
    expect(xml).toContain(`/articles/${a.slug}</loc>`);
  }
});

test("記事の最後に「関連する記事」が並び、押すとその記事が開く（探索の記事 → アルゴリズムの記事）", async ({ page }) => {
  await page.goto("/fe/articles/kamoku-b-search");
  const related = page.locator("section", { has: page.getByRole("heading", { name: "関連する記事", level: 2 }) });
  await expect(related).toBeVisible();
  const algorithm = getArticleTitle("kamoku-b-algorithm");
  await related.getByRole("link", { name: algorithm }).click();
  await expect(page).toHaveURL(/\/articles\/kamoku-b-algorithm$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(algorithm);

  // 分野が重ならない記事（情報セキュリティ）は「ほかの記事」の側に並ぶ
  await page.goto("/fe/articles/kamoku-b-search");
  const others = page.locator("section", { has: page.getByRole("heading", { name: "ほかの記事", level: 2 }) });
  await expect(others.getByRole("link", { name: getArticleTitle("kamoku-b-security") })).toBeVisible();
});

/** 記事の題名（ARTICLES から） */
function getArticleTitle(slug: string): string {
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) throw new Error(`記事がありません: ${slug}`);
  return a.title;
}

test("トップページとフッターから、記事へ行ける", async ({ page }) => {
  await page.goto("/fe");
  await page.getByRole("main").getByRole("link", { name: ARTICLES[0].title }).click();
  await expect(page).toHaveURL(`/fe/articles/${ARTICLES[0].slug}`);

  // フッター（contentinfo）のリンクから、記事の一覧へ
  await page.getByRole("contentinfo").getByRole("link", { name: "科目Bの解説記事" }).click();
  await expect(page).toHaveURL("/fe/articles");
});

for (const a of ARTICLES) {
  test(`記事 ${a.slug}：最後に「今日の1問」へのリンクが並び、押すと問題ページが開く`, async ({ page, request }) => {
    test.skip(deliveredIds.length === 0, "配信した問題がまだありません");
    await page.goto(`/fe/articles/${a.slug}`);
    const section = page.getByTestId("article-daily-questions");
    await expect(section.getByRole("heading", { level: 2, name: /今日の1問/ })).toBeVisible();

    // 問題ページへのリンク（「今日の1問 No.◯：分野（…）」）。行き先は、どれも配信した問題
    const links = section.getByRole("link", { name: /^今日の1問 No\.\d+：/ });
    const hrefs = await links.evaluateAll((els) => els.map((l) => l.getAttribute("href") ?? ""));
    expect(hrefs.length).toBeGreaterThan(0);
    // リンクには住所の頭（/fe）が付いているので、"/fe/q/" の後ろが問題の ID（2026-12-21）
    for (const href of hrefs) expect(deliveredIds).toContain(href.slice("/fe/q/".length));

    /*
      記事に分野（relatedSubCategories）を書いてあり、その分野の問題を配信済みなら、並ぶのはその分野の問題だけ。
      まだ配信していないときは、分野を問わず新しい問題が並ぶ（見出しは「最近の今日の1問」）。
    */
    const related = a.relatedSubCategories;
    const subCategoryOf = (id: string) => SNS_BODIES.find((b) => b.id === id)?.subCategory;
    if (related && deliveredIds.some((id) => related.some((s) => s === subCategoryOf(id)))) {
      await expect(section.getByRole("heading", { level: 2, name: "この分野の今日の1問" })).toBeVisible();
      for (const href of hrefs) expect(related).toContain(subCategoryOf(href.slice("/fe/q/".length)));

      /*
        説明の文（「◯◯・△△の問題です。」）に出る分野は、リストに並んだ問題の分野と同じであること。
        記事に設定した分野のうち、まだ配信していない分野（リストにない分野）を書いてしまわないかを確かめる。
        順は、記事に設定した分野（relatedSubCategories）の順。
      */
      const listed = related.filter((s) => hrefs.some((href) => subCategoryOf(href.slice("/fe/q/".length)) === s));
      const fieldsText = listed.map((s) => SUB_CATEGORY_LABELS[s]).join("・");
      await expect(section.getByText(`${fieldsText}の問題です。`)).toBeVisible();
    } else {
      await expect(section.getByRole("heading", { level: 2, name: "最近の今日の1問" })).toBeVisible();
    }

    /*
      正解・解説は出さない（リンクだけ）。画面に見えるかではなく、サーバーが返す HTML の文字そのものを確かめる
      （request.get ＝ ブラウザで開かずに HTML を受け取る。見えない形で HTML に入っていても見落とさないため）。
      解説の見出し（「出題のねらい」「選択肢ごとの解説」）も、正解・解説のデータの名前（choiceNotes）も入っていないこと。
      まだ配信していない問題へのリンクもないこと（これから投稿する問題を前もって見せないため）。
    */
    const html = await (await request.get(`/fe/articles/${a.slug}`)).text();
    expect(html).not.toContain("出題のねらい");
    expect(html).not.toContain("選択肢ごとの解説");
    expect(html).not.toContain("choiceNotes");
    if (futureId) expect(html).not.toContain(`/q/${futureId}"`);

    // getByRole は見えている要素だけを数える（前のページが見えない形で残っていても、取り違えない）
    await links.first().click();
    await expect(page).toHaveURL(hrefs[0]);
    await expect(page.getByRole("article", { name: "問題" })).toBeVisible();
  });
}
