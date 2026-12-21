/*
  ================================================================
  公開の問題ページ（/q/[問題ID]）の確認（M1.5）
  ================================================================
  X の「今日の1問」の投稿から来た人が、ログインなしで解いて、答えと解説を見られることを確かめます。
    1. 問題を開き、答えを選んで「解答する」を押すと、正誤と解説が出て、無料の模擬試験へ進める
    2. まだ配信していない（配信の当日までの）問題は、採点する前のページ（HTML）に、正解・解説が入っていない
    5. 配信が終わった（配信の翌日からの）問題は、正解・解説が最初から HTML に入っていて、「正解と解説を見る」で開く
       （2026-11-16 の SEO の更新。shared/sns.ts の isSnsExplanationPublic）
    3. 問題プールの問題（alg-0001 など）は、このページでも画像の URL でも見られない
    4. 「今日の1問」の画像（PNG）が取れる
    6. 問題ページの最後に「前に配信した問題・次に配信した問題・同じ分野の問題」へのリンクがあり、押すとその問題が開く
       （2026-11-18 の SEO の更新：内部リンク。リンクするのは配信した問題だけ）
    7. 問題ページの最後に「この分野の解説記事」があり、押すと記事が開く
       （2026-11-21 の SEO の更新：問題ページ → 記事の内部リンク。記事は src/lib/articles.ts の pickArticlesForSubCategory で選ぶ）
    8. 解説が載っている（配信の翌日からの）問題ページには noindex がなく、sitemap.xml に載る。
       まだ解説が載っていない（配信の当日まで・まだ配信していない）問題ページには「X-Robots-Tag: noindex, follow」が付き、
       sitemap.xml に載らない（2026-11-21 の SEO の更新。src/proxy.ts・src/app/sitemap.ts）

  ゲストのままで確かめられるので、テスト用の利用者は使いません。

  ■ 公開された画面（E2E_BASE_URL）に当てるとき
    本番では、開発者が確認した問題（status が reviewed）だけを出します。
    まだ確認前の問題しかないときは、1・2・4 を飛ばします（手元の開発サーバーでは、確認前の問題も出る）。
*/
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import queueJson from "../../content/sns/queue.json";
import { jstDate } from "../../shared/date";
import { pickArticlesForSubCategory } from "../../src/lib/articles";
import { deliveredSnsItems, isPostableStatus, isSnsExplanationPublic, snsQueueSchema } from "../../shared/sns";
import { SNS_BODIES } from "../../shared/sns-bodies";

// 公開された画面に当てるときは、確認済みの問題だけ。手元では、最初の1問
const isRemote = Boolean(process.env.E2E_BASE_URL);
const target = isRemote ? SNS_BODIES.find((b) => isPostableStatus(b.status)) : SNS_BODIES[0];

/*
  配信の予定（queue.json）と今日の日付から、「配信が終わった問題」と「まだ配信していない問題」を1問ずつ選ぶ。
  まだ配信していない問題は、念のため2日以上先のもの（テストの途中で日付が変わっても、解説が出始めないように）。
  公開された画面に当てるときは、確認済み（reviewed）の問題だけから選ぶ。
*/
const queue = snsQueueSchema.parse(queueJson);
const today = jstDate(new Date());
const visible = (questionId: string) =>
  !isRemote || isPostableStatus(SNS_BODIES.find((b) => b.id === questionId)?.status);
const pastId = queue.find((q) => isSnsExplanationPublic(queue, q.questionId, today) && visible(q.questionId))?.questionId;
const dayAfterTomorrow = jstDate(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000));
const futureId = queue.find((q) => q.date > dayAfterTomorrow && visible(q.questionId))?.questionId;

test.describe("配信専用の問題", () => {
  test.skip(!target, "公開してよい（reviewed の）配信専用の問題が、まだありません");
  const id = target?.id ?? "";

  test("答えを選んで解答すると、正誤と解説が出て、無料の模擬試験へ進める", async ({ page }) => {
    await page.goto(`/fe/q/${id}`);
    await expect(page.getByRole("heading", { level: 1, name: "今日の1問" })).toBeVisible();
    await expect(page.getByTestId("sns-question")).toBeVisible();

    // 答えを選ぶまでは「解答する」を押せない
    const submit = page.getByRole("button", { name: "解答する" });
    await expect(submit).toBeDisabled();
    /*
      「ア」を押して、「解答する」が押せるようになるまで待つ。
      ページが出た直後は、ボタンがまだ動かないことがある（ハイドレーション＝サーバーが作った HTML に、
      ブラウザ側で「押したら動く」しくみを結び付ける処理が、終わっていないため）。
      toPass ＝ 中の確認が通るまで、少し待ってはやり直す Playwright の機能。
    */
    await expect(async () => {
      await page.getByRole("button", { name: "ア", exact: true }).click();
      await expect(submit).toBeEnabled({ timeout: 1000 });
    }).toPass();
    await submit.click();

    // 正誤（「正解です」か「不正解です（正解は …）」）と、解説が出る
    await expect(page.getByTestId("sns-verdict")).toContainText(/正解です|不正解です/);
    await expect(page.getByRole("heading", { name: "出題のねらい" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "選択肢ごとの解説" })).toBeVisible();

    await page.getByRole("link", { name: "模擬試験を見る" }).click();
    await expect(page).toHaveURL("/fe/mock");
  });

  test("解答の前とあとの画面に、アクセシビリティの重大な問題がなく、スマホ幅で横にはみ出さない", async ({ page }) => {
    /*
      axe ＝ 画面を自動で調べて、読み上げソフトで使えない・色の差が足りない、などの問題を見つける道具。
      重大度が serious・critical のものを 0 件にします（tests/e2e/a11y.spec.ts と同じ基準。
      あちらはログインが必要なので、ゲストだけで確かめられるこのページは、ここで調べています）。
    */
    const seriousIssues = async () => {
      const results = await new AxeBuilder({ page }).analyze();
      return results.violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id}（${v.impact}・${v.nodes.length}件）：${v.help}`);
    };
    // 横にはみ出した幅（px）。0 なら、横スクロールが出ていない
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(`/fe/q/${id}`);
    await expect(page.getByTestId("sns-question")).toBeVisible();
    expect(await seriousIssues()).toEqual([]);
    expect(await overflow()).toBe(0);

    const submit = page.getByRole("button", { name: "解答する" });
    await expect(async () => {
      await page.getByRole("button", { name: "ア", exact: true }).click();
      await expect(submit).toBeEnabled({ timeout: 1000 });
    }).toPass();
    await submit.click();
    await expect(page.getByTestId("sns-verdict")).toBeVisible();
    expect(await seriousIssues()).toEqual([]);
    expect(await overflow()).toBe(0);
  });

  test("まだ配信していない問題は、採点する前の HTML に、正解・解説が入っていない", async ({ request }) => {
    test.skip(!futureId, "これから配信する予定の問題がありません");
    // request.get ＝ ブラウザで開くのではなく、サーバーが返す HTML の文字そのものを受け取る
    const html = await (await request.get(`/fe/q/${futureId}`)).text();
    expect(html).toContain("今日の1問");
    expect(html).not.toContain("出題のねらい");
    expect(html).not.toContain("選択肢ごとの解説");
    expect(html).not.toContain("choiceNotes");
    expect(html).not.toContain("正解と解説を見る");
  });

  test("配信が終わった問題は、正解・解説が HTML に入っていて、「正解と解説を見る」を押すと開く", async ({ page, request }) => {
    test.skip(!pastId, "配信が終わった問題がまだありません");
    // 検索エンジンが読む HTML（サーバーが返す文字そのもの）に、解説まで入っている
    const html = await (await request.get(`/fe/q/${pastId}`)).text();
    expect(html).toContain("正解と解説を見る");
    expect(html).toContain("この問題のポイント");

    // 画面では、正解と解説ははじめは閉じていて、押すと開く（解く前にうっかり答えが目に入らないように）
    await page.goto(`/fe/q/${pastId}`);
    const past = page.getByTestId("sns-past-explanation");
    await expect(past).toContainText("に配信した問題です");
    // 出題のねらいは「この問題のポイント」として、閉じずに見える（2026-12-13 の SEO の直し）。正解の記号は入っていない
    await expect(past.getByRole("heading", { name: "この問題のポイント" })).toBeVisible();
    await expect(past.getByTestId("sns-point")).not.toBeEmpty();
    await expect(past.getByRole("heading", { name: "正解", exact: true })).toBeHidden();
    await past.getByText("正解と解説を見る").click();
    await expect(past.getByRole("heading", { name: "正解", exact: true })).toBeVisible();
    // 開いた中では、同じ文（出題のねらい）をくり返さない
    await expect(past.getByRole("heading", { name: "出題のねらい" })).toHaveCount(0);
  });

  test("問題ページに、この分野の解説記事へのリンクがあり、押すと記事が開く", async ({ page }) => {
    // 画面に出るはずの記事（問題の細かい分野で選ぶ。選び方の細かい確かめは src/lib/articles.test.ts）
    const expected = pickArticlesForSubCategory(target!.subCategory, target!.category);

    await page.goto(`/fe/q/${id}`);
    const section = page.getByRole("region", { name: "この分野の解説記事" });
    await expect(section).toBeVisible();
    // リンクの文字は記事の題名で、行き先は /articles/<名前>
    const links = section.getByRole("link");
    await expect(links).toHaveCount(expected.length);
    for (const [i, a] of expected.entries()) {
      await expect(links.nth(i)).toHaveText(a.title);
      await expect(links.nth(i)).toHaveAttribute("href", `/fe/articles/${a.slug}`);
    }

    // 1本目を押すと、その記事が開く（見出し h1 が記事の題名）
    await links.first().click();
    await expect(page).toHaveURL(`/fe/articles/${expected[0].slug}`);
    await expect(page.getByRole("heading", { level: 1, name: expected[0].title })).toBeVisible();
  });

  test("「今日の1問」の画像（PNG）が取れる", async ({ request }) => {
    const response = await request.get(`/fe/q/${id}/x-image`);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
    // 中身が空でないこと（PNG は必ず「\x89PNG」で始まる）
    expect((await response.body()).subarray(1, 4).toString()).toBe("PNG");
  });
});

test("sitemap.xml に、解説が載った問題ページが載っていて、まだ配信していない問題・問題プールの問題は載っていない（SEO）", async ({ request }) => {
  const xml = await (await request.get("/fe/sitemap.xml")).text();
  // 配信が終わった（解説が載っている）問題があれば、その問題ページの URL が載っている
  if (pastId) expect(xml).toContain(`/q/${pastId}</loc>`);
  // まだ配信していない問題は載っていない（2026-11-21 から。中身の薄いページを検索に出さないため）
  if (futureId) expect(xml).not.toContain(`/q/${futureId}</loc>`);
  expect(xml).not.toContain("/q/alg-");
  expect(xml).not.toContain("/q/sec-");
});

/*
  検索に出すか（noindex）を、見に来た日で決めていること（2026-11-21 の SEO の更新。開発者の決定）。
  noindex は、ページの <meta name="robots"> ではなく、応答ヘッダー X-Robots-Tag で付けている（src/proxy.ts の説明）。
  どちらで付いても検索エンジンには同じ意味なので、両方を調べる。
*/
test("解説が載った問題ページには noindex がなく、まだ配信していない問題ページには noindex, follow が付く（SEO）", async ({ request }) => {
  /**
   * ページを取りに行き、noindex の印（応答ヘッダーと meta）を返す。
   * @param questionId 問題ID
   */
  const robotsOf = async (questionId: string) => {
    const response = await request.get(`/fe/q/${questionId}`);
    expect(response.status(), questionId).toBe(200);
    const html = await response.text();
    return {
      header: response.headers()["x-robots-tag"] ?? null,
      metaNoindex: /<meta name="robots" content="[^"]*noindex/.test(html),
    };
  };

  test.skip(!pastId && !futureId, "配信が終わった問題も、これから配信する問題もありません");
  if (pastId) expect(await robotsOf(pastId)).toEqual({ header: null, metaNoindex: false });
  if (futureId) expect(await robotsOf(futureId)).toEqual({ header: "noindex, follow", metaNoindex: false });

  // 今日配信した問題（まだ解説が載っていない）にも付く。解説が載るのは翌日から
  const todayId = queue.find((q) => q.date === today && q.approved && visible(q.questionId))?.questionId;
  if (todayId) expect((await robotsOf(todayId)).header).toBe("noindex, follow");
});

test("問題ページの題名と説明文は、ページごとに違う（SEO：同じ内容のページに見られないように）", async ({ request }) => {
  const reviewed = SNS_BODIES.filter((b) => isPostableStatus(b.status)).slice(0, 3);
  test.skip(reviewed.length < 2, "比べられる問題が2問以上ありません");
  const metas = [];
  for (const b of reviewed) {
    const html = await (await request.get(`/fe/q/${b.id}`)).text();
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
    const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
    expect(title).toContain(`No.${Number(b.id.slice(4))}`);
    metas.push({ title, description });
  }
  expect(new Set(metas.map((m) => m.title)).size).toBe(metas.length);
  expect(new Set(metas.map((m) => m.description)).size).toBe(metas.length);
});

test("問題プールの問題（alg-0001）は、公開の問題ページでは見られない", async ({ page, request }) => {
  await page.goto("/fe/q/alg-0001");
  await expect(page.getByRole("heading", { level: 1, name: "ページが見つかりません" })).toBeVisible();
  await expect(page.getByTestId("sns-question")).toHaveCount(0);

  // 画像の URL も 404（画像には問題文がそのまま入るので、ここも閉じておく）
  expect((await request.get("/fe/q/alg-0001/x-image")).status()).toBe(404);
  // 形は合っているが、ない番号も 404
  expect((await request.get("/fe/q/sns-9999/x-image")).status()).toBe(404);
});

/*
  今日の1問の一覧（/q。2026-11-16 の SEO の更新）。
  配信した問題（今日の分まで）だけを、分野ごとに並べる。まだ配信していない問題は並べない（前もって見せないため）。
*/
test("今日の1問の一覧：配信した問題へのリンクが分野ごとに並び、まだ配信していない問題は並ばない", async ({ page }) => {
  test.skip(!pastId, "配信が終わった問題がまだありません");
  await page.goto("/fe/q");
  await expect(page.getByRole("heading", { level: 1, name: "今日の1問 一覧" })).toBeVisible();
  await expect(page.getByText(/これまでに配信した問題：\d+問/)).toBeVisible();
  await expect(page.locator(`main a[href="/fe/q/${pastId}"]`)).toBeVisible();
  if (futureId) await expect(page.locator(`main a[href="/fe/q/${futureId}"]`)).toHaveCount(0);

  // 一覧から問題ページへ進め、問題ページのパンくずから一覧へ戻れる
  await page.locator(`main a[href="/fe/q/${pastId}"]`).click();
  await expect(page).toHaveURL(`/fe/q/${pastId}`);
  const crumbs = page.getByRole("navigation", { name: "パンくず" });
  await expect(crumbs.getByText(/^No\.\d+$/)).toHaveAttribute("aria-current", "page");
  await crumbs.getByRole("link", { name: "今日の1問" }).click();
  await expect(page).toHaveURL("/fe/q");
});

test("問題ページとセットの開始画面に、パンくずの構造化データ（BreadcrumbList）がある", async ({ request }) => {
  test.skip(!target, "公開してよい配信専用の問題が、まだありません");
  for (const [path, names] of [
    [`/q/${target?.id}`, ["トップ", "今日の1問"]],
    ["/sets/mock-01", ["トップ", "模擬試験", "模擬試験 第1回"]],
  ] as const) {
    const html = await (await request.get(`/fe${path}`)).text(); // 住所の頭 /fe を付けて開く（2026-12-21）
    // <script type="application/ld+json"> の中身を全部取り出し、BreadcrumbList を探す
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const crumb = blocks.find((b) => b["@type"] === "BreadcrumbList");
    expect(crumb, path).toBeTruthy();
    const listed = crumb.itemListElement.map((i: { name: string }) => i.name);
    for (const name of names) expect(listed).toContain(name);
  }
});

/*
  問題ページの「前に配信した問題・次に配信した問題・同じ分野の問題」（2026-11-18 の SEO の更新：内部リンク）。
  配信した問題（新しい順）の2番目のページを開くと、前（3番目）と次（1番目）の両方があるはず。
  リンクの行き先は、どれも配信した問題で、まだ配信していない問題へのリンクはない。
*/
test("問題ページに、前に配信した問題・次に配信した問題・同じ分野の問題へのリンクがあり、押すとその問題が開く", async ({ page }) => {
  const delivered = deliveredSnsItems(queue, today)
    .map((q) => q.questionId)
    .filter(visible);
  test.skip(delivered.length < 3, "配信した問題が3問以上ありません");
  const [newer, current, older] = delivered;

  await page.goto(`/fe/q/${current}`);
  const related = page.getByTestId("sns-related");
  await expect(related.getByRole("heading", { level: 2, name: "ほかの問題も解く" })).toBeVisible();

  // リンクの文字は「前に配信した問題：No.◯：分野（…）」の形で、何の問題かが分かる（前・次は配信の順。番号の順ではない）
  const prevLink = related.getByRole("link", { name: /^前に配信した問題：No\.\d+：/ });
  const nextLink = related.getByRole("link", { name: /^次に配信した問題：No\.\d+：/ });
  await expect(prevLink).toHaveAttribute("href", `/fe/q/${older}`);
  await expect(nextLink).toHaveAttribute("href", `/fe/q/${newer}`);

  // リンク先は、どれも配信した問題（これから配信する問題を前もって見せない）
  const hrefs = await related.getByRole("link").evaluateAll((links) => links.map((l) => l.getAttribute("href") ?? ""));
  // リンクには住所の頭（/fe）が付いている（2026-12-21）
  for (const href of hrefs.filter((h) => h.startsWith("/fe/q/"))) {
    expect(delivered).toContain(href.slice("/fe/q/".length));
  }
  if (futureId) expect(hrefs).not.toContain(`/fe/q/${futureId}`);

  // 「次に配信した問題」を押すと、その問題のページが開く
  /*
    getByRole は、画面に見えていない要素を数えない。Next.js 16 は、戻るボタンに備えて前のページを
    見えない形で残しておくことがある（getByTestId だと、前のページの問題も数えてしまう）ので、見出しで確かめる。
  */
  await nextLink.click();
  await expect(page).toHaveURL(`/fe/q/${newer}`);
  await expect(page.getByRole("heading", { level: 1, name: `No.${Number(newer.slice(4))}：` })).toBeVisible();
  await expect(page.getByRole("article", { name: "問題" })).toBeVisible();
});
