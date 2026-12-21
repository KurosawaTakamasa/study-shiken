/*
  入口のサイト（study-shiken.com）の通し確認（MX-5）。
    1. トップが開け、基本情報のカードのボタンが study-shiken.com/fe を指す（2026-12-21 に住所の頭の下へ移した）
    2. AWS AI プラクティショナーのカードも「公開中」で、aif.study-shiken.com を指す（2026-11-29 に公開）
    3. 運営者のページに肩書きが出て、名前は出ない
    4. スマホ幅（375px）で横にはみ出さない
    5. 「対応」の札（2026-12-06 H-2）：資格の6つのカードに札が1つずつ出て、共通テスト（情報Ⅰ・生物）には出ない
*/
import { EXAMS } from "../../src/lib/exams";
import { ARTICLE_LINKS } from "../../src/lib/home-content";
import { NEWS } from "../../src/lib/news";
// test・expect は、テストごとに別の送り元の IP を名乗る準備をしたもの（./fixtures.ts。手元の API の回数の制限のため）
import { expect, test } from "./fixtures";

test("トップ：基本情報・AWS AI・情報Ⅰ・生物のカードは study-shiken.com/<住所> へ（どれも公開中）", async ({ page }) => {
  const res = await page.goto("/");
  expect(res?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1, name: "スタディしけん" })).toBeVisible();

  // 公開中の試験は「準備中」の印がなく、ボタンがそのサイトを指す（2026-11-29 から「公開中」の印は出さない）
  for (const id of ["fe", "aif", "joho1", "bio"]) {
    const card = page.getByTestId(`exam-${id}`);
    await expect(card.getByTestId("exam-status")).toHaveCount(0);
    // 2026-12-20〜21 に、どれも入口の下（study-shiken.com/<住所>）へ移した（docs/spec/23-path-migration.md）
    await expect(card.getByRole("link")).toHaveAttribute("href", `https://study-shiken.com/${id}`);
  }
  // 試験は分野ごとにまとまる：基本情報は情報処理技術者試験、AWS AI はクラウド・AI、情報Ⅰ・生物は共通テスト
  await expect(page.getByTestId("category-ipa").getByTestId("exam-fe")).toBeVisible();
  // 情報処理安全確保支援士（科目A-2）は、基本情報の横（2026-12-05）
  await expect(page.getByTestId("category-ipa").getByTestId("exam-sc")).toBeVisible();
  await expect(page.getByTestId("category-cloud-ai").getByTestId("exam-aif")).toBeVisible();
  // AWS 認定は4つ。おすすめの順番（CLF → AIF → SAA）が出て、押すとそのカードへ移る（2026-12-03 の組み直し）。
  // AI Business Strategist（aib）は順番には入れず、カードだけ同じ分野に並ぶ（2026-12-03）
  for (const id of ["clf", "saa", "aib"]) {
    await expect(page.getByTestId("category-cloud-ai").getByTestId(`exam-${id}`)).toBeVisible();
  }
  const path = page.getByTestId("path-cloud-ai");
  await expect(path.getByRole("listitem")).toHaveText([/クラウドプラクティショナー/, /AI プラクティショナー/, /ソリューションアーキテクト アソシエイト/]);
  await path.getByRole("link", { name: /ソリューションアーキテクト アソシエイト/ }).click();
  await expect(page).toHaveURL(/#exam-card-saa$/);
  await expect(page.getByTestId("category-kyotsu").getByTestId("exam-joho1")).toBeVisible();
  await expect(page.getByTestId("category-kyotsu").getByTestId("exam-bio")).toBeVisible();

  // お知らせは新しいものから決まった数だけ出るので、いちばん新しいお知らせの日付で確かめる。
  // 前は日付を書いていたが、お知らせを足すたびに古くなるので、news.ts の先頭から作る（2026-12-15）
  const [y, m, d] = NEWS[0].date.split("-").map(Number);
  await expect(page.getByTestId("news")).toContainText(`${y}年${m}月${d}日`);
  // 非公式の表記
  await expect(page.locator("footer")).toContainText("関係のない非公式の学習サイト");
});

/*
  2026-12-13（開発者の決定「案B」。入口が見にくい、の見直し）：
  見出しのすぐ下に「試験を選ぶ」の一覧があり、全部の試験の小さなカードが、それぞれのサイトを指す。
  PC の最初の画面（1280×800）に一覧が入り、ログインしていない人の登録の案内は、一覧より下に見える。
*/
test("試験を選ぶ：全部の試験の小さなカードが最初の画面にあり、登録の案内は一覧の下", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const picker = page.getByTestId("exam-picker");
  await expect(picker.getByRole("heading", { level: 2, name: "試験を選ぶ" })).toBeVisible();
  for (const exam of EXAMS) {
    await expect(picker.getByTestId(`pick-${exam.id}`)).toHaveAttribute("href", exam.url);
  }
  // 一覧の最初のカードは、最初の画面（下に動かさずに見える範囲）にある
  await expect(picker.getByTestId(`pick-${EXAMS[0].id}`)).toBeInViewport();
  // 登録の案内（ログインしていない人）は、一覧より下に出る（HTML の順は欄が先。CSS の order で並べかえている）
  const guest = page.getByTestId("home-guest");
  await expect(guest).toBeVisible();
  expect((await guest.boundingBox())!.y).toBeGreaterThan((await picker.boundingBox())!.y);
  // くわしいカードのボタンは短い文字で、読み上げの名前には試験の名前が入る
  await expect(page.getByTestId("exam-fe").getByRole("link", { name: "基本情報技術者試験 科目Bの演習をはじめる" })).toHaveText("演習をはじめる");
  // フッターの非公式の表記に、G検定の JDLA も入る
  await expect(page.locator("footer")).toContainText("日本ディープラーニング協会");
});

test("運営者のページ：肩書きが出て、構造化データ（AboutPage）がある", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1, name: "運営者について" })).toBeVisible();
  await expect(page.locator("main")).toContainText("専門学校で情報処理技術者試験の授業を担当する教員");
  const types = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((s) => s.map((x) => JSON.parse(x.textContent ?? "{}")["@type"]));
  expect(types).toContain("AboutPage");
});

test("トップの正規の URL と構造化データ（WebSite・Organization）", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://study-shiken.com");
  const types = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((s) => s.map((x) => JSON.parse(x.textContent ?? "{}")["@type"]));
  expect(types).toEqual(expect.arrayContaining(["WebSite", "Organization"]));
});

test.describe("スマホ幅（375px）", () => {
  test.use({ viewport: { width: 375, height: 800 } });
  test("トップと運営者のページが横にはみ出さない", async ({ page }) => {
    for (const path of ["/", "/about"]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });
});

test("利用規約とプライバシーポリシーは入口のサイトにあり、すべてのサイトが対象（2026-11-29 に基本情報のサイトから移した）", async ({ page }) => {
  await page.goto("/legal/terms");
  await expect(page.getByRole("heading", { level: 1, name: "利用規約" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "第3条（料金）" })).toBeVisible();
  await expect(page.getByText(/study-shiken\.com\/aif\//).first()).toBeVisible();
  // 2026-12-06 に第2条へ未成年の項を足し、2026-12-21 に「本サービス」の範囲の住所を書き直して改定した
  await expect(page.getByText(/改定日：2026年12月21日/)).toBeVisible();
  await expect(page.getByText(/未成年の方は、親権者などの法定代理人の同意を得たうえで/)).toBeVisible();
  // 規約の中のプライバシーポリシーへのリンクは、同じ入口のサイトの中
  await page.getByRole("link", { name: "プライバシーポリシー" }).first().click();
  await expect(page).toHaveURL(/\/legal\/privacy$/);
  await expect(page.getByRole("heading", { level: 2, name: "3. 本サービスのサイトの間での取扱い" })).toBeVisible();
  // フッターのリンクも入口の中を指す
  await expect(page.locator("footer").getByRole("link", { name: "利用規約" })).toHaveAttribute("href", "/legal/terms");
});

test("目的から選ぶ：分野の札を押すと、その分野の見出しへ移り、その札が選ばれた形になる（2026-12-06 G-3 で4枚のカードから札の列に）", async ({ page }) => {
  await page.goto("/");
  // 札の testid は、前の4枚のカードと同じ goal-<id> のまま（押す先も同じ #cat-<id>）
  await page.getByTestId("goal-kyotsu").click();
  await expect(page).toHaveURL(/#cat-kyotsu$/);
  await expect(page.getByRole("heading", { level: 2, name: "大学入学共通テスト" })).toBeInViewport();
  await expect(page.getByTestId("goal-kyotsu")).toHaveAttribute("aria-current", "location");
  await expect(page.getByTestId("goal-ipa")).not.toHaveAttribute("aria-current", /.*/);
});

test.describe("分野の札の列（2026-12-06 G-3）", () => {
  test("札は分野の数だけあり、上に貼りついて、見出しは札に隠れない", async ({ page }) => {
    await page.goto("/");
    const chips = page.getByTestId("category-chips");
    // 2026-12-13：「AWS」の札は「クラウド・AI」に（この分野に G検定が入ったため）
    // 2026-12-15：Python 3 実践試験を公開して「プログラミング」の札が増えた
    await expect(chips.getByRole("link")).toHaveText(["IT 国家試験", "クラウド・AI", "プログラミング", "共通テスト"]);
    await page.getByTestId("goal-cloud-ai").click();
    await expect(page.getByTestId("goal-cloud-ai")).toHaveAttribute("aria-current", "location");
    // 札の列は画面のいちばん上に貼りつき、移った先の見出しは、札の列より下に見える
    await expect.poll(async () => (await chips.boundingBox())?.y).toBeLessThanOrEqual(1);
    const bar = (await chips.boundingBox())!;
    const head = (await page.getByRole("heading", { level: 2, name: "クラウド・AI の資格" }).boundingBox())!;
    expect(head.y).toBeGreaterThanOrEqual(bar.y + bar.height - 1);
  });

  test("トップではページの中の移動がなめらか。動きを減らす設定の人と、ほかのページではなめらかにしない", async ({ page }) => {
    const behavior = () => page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
    await page.goto("/");
    expect(await behavior()).toBe("smooth");
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await behavior()).toBe("auto");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/about");
    expect(await behavior()).toBe("auto");
  });

  test("指で動かしても、見えている分野の札が選ばれ、特長まで来るとどれも選ばれない", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("heading", { level: 2, name: "情報処理技術者試験（国家試験）" }).evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
    await expect(page.getByTestId("goal-ipa")).toHaveAttribute("aria-current", "location");
    await page.locator("#home-features").evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
    await expect(page.locator('[data-testid^="goal-"][aria-current]')).toHaveCount(0);
  });

  test("まず読む記事（2026-12-13 から1本め）が開いて見え、すべて見るのリンクがあり、比べる表は分野の中にある", async ({ page }) => {
    await page.goto("/");
    const fe = page.getByTestId("shelf-fe");
    // 2026-12-13（案B）：開いて見せるのは1本だけ。2本め・3本めは「ほかの記事」の欄にたたむ（ページを短くするため）
    await expect(fe.locator('[data-testid^="featured-"]')).toHaveCount(1);
    await expect(fe.getByTestId("featured-kamoku-b-overview")).toBeVisible();
    await expect(fe.getByTestId("featured-kamoku-b-overview")).toHaveAttribute("href", "https://study-shiken.com/fe/articles/kamoku-b-overview");
    // 「すべて見る」は、見た目は短く、読み上げでは「◯◯の記事をすべて見る（n本）」
    // （読み上げの名前は、隠した文字と見える文字の間に空白が入ることがあるので、\s* で許す）
    const all = fe.getByTestId("all-articles-fe");
    await expect(all).toHaveAccessibleName(/^基本情報技術者試験 科目Bの記事を\s*すべて見る（6本）$/);
    await expect(all).toHaveAttribute("href", "https://study-shiken.com/fe/articles");
    // 比べる表は、下にまとめず、関係する分野の中（たたんだ欄）
    await expect(page.getByTestId("category-ipa").getByTestId("compares-ipa")).toContainText("基本情報と AWS AI の比べ方");
    await expect(page.getByTestId("category-cloud-ai").getByTestId("compares-cloud-ai")).toContainText("AWS 認定の4つの比べ方");
  });
});

test("SEO（2026-11-29）：トップに分野（比べる表は 2026-12-06 G-3 から分野の中）・特長・よくある質問と、構造化データ（ItemList・FAQPage）がある", async ({ page }) => {
  await page.goto("/");
  // 2026-12-06 G-3：比べる表を分野の中へ移したので、h2「試験を比べる」はなくなった（表の題名は、分野の中の h3）
  // 2026-12-13：「目的から選ぶ」は「試験を選ぶ」（全部の試験の小さなカードの一覧）に変わった
  for (const name of ["試験を選ぶ", "情報処理技術者試験（国家試験）", "クラウド・AI の資格", "プログラミングの資格", "大学入学共通テスト", "スタディしけんの特長", "よくある質問"]) {
    await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "基本情報と AWS AI の比べ方", level: 3 })).toBeVisible();
  // まず読む記事は開いた形で見える（2026-12-06 G-3）
  const feArticle = page.locator('a[href="https://study-shiken.com/fe/articles/kamoku-b-overview"]');
  await expect(feArticle).toHaveCount(1);
  await expect(feArticle).toBeVisible();
  // まず読む3本に入らない記事は、分野の「ほかの記事」にたたんである。たたんでいても HTML にあり、開くと見える
  const feRest = page.locator('a[href="https://study-shiken.com/fe/articles/kamoku-b-trace"]');
  await expect(feRest).toHaveCount(1);
  await page.getByTestId("articles-ipa").locator("summary").click();
  await expect(feRest).toBeVisible();
  await expect(page.locator('a[href="https://study-shiken.com/aif/articles/aif-overview"]')).toHaveCount(1);
  // 情報処理安全確保支援士の記事も、情報処理技術者試験の分野の中に並ぶ（2026-12-05）
  await expect(page.locator('a[href="https://study-shiken.com/sc/articles/sc-overview"]')).toHaveCount(1);
  // CLF・SAA の記事も、AWS 認定の分野の中に並ぶ（2026-12-03）
  await expect(page.locator('a[href="https://study-shiken.com/clf/articles/clf-overview"]')).toHaveCount(1);
  await expect(page.locator('a[href="https://study-shiken.com/saa/articles/saa-overview"]')).toHaveCount(1);
  await expect(page.locator('a[href="https://study-shiken.com/aib/articles/aib-overview"]')).toHaveCount(1);
  await expect(page.locator('a[href="https://study-shiken.com/bio/articles/kiso-study-plan"]')).toHaveCount(1);
  // SEO を落とさない（2026-12-06 G-3）：どの試験の、どの記事へのリンクも、トップの HTML にちょうど1つある
  for (const { examId, items } of ARTICLE_LINKS) {
    const url = EXAMS.find((e) => e.id === examId)!.url;
    for (const a of items) await expect(page.locator(`a[href="${url}/articles/${a.slug}"]`), a.slug).toHaveCount(1);
  }
  // 構造化データ：画面の質問の数と、FAQPage の質問の数が同じ
  const types = await page.locator('script[type="application/ld+json"]').allTextContents();
  const data = types.map((t) => JSON.parse(t));
  expect(data.map((d) => d["@type"])).toEqual(expect.arrayContaining(["WebSite", "ItemList", "FAQPage"]));
  const faq = data.find((d) => d["@type"] === "FAQPage");
  const shown = await page.locator("#home-faq").locator("..").locator("summary h3").count();
  expect(faq.mainEntity).toHaveLength(shown);
});

test("「対応」の札：資格のカードに1つずつ（文は roadmap の coverage）。共通テストのカードには出さない", async ({ page }) => {
  await page.goto("/");
  for (const exam of EXAMS) {
    const badge = page.getByTestId(`exam-${exam.id}`).getByTestId("exam-coverage");
    if (exam.coverageLabel) {
      await expect(badge).toHaveText(exam.coverageLabel);
    } else {
      await expect(badge).toHaveCount(0);
    }
  }
  // 文の例：CLF は試験コード、SAA は SAA-C03、AIB はベータ試験の問題数・時間
  await expect(page.getByTestId("exam-clf").getByTestId("exam-coverage")).toHaveText("試験 CLF-C02 に対応");
  await expect(page.getByTestId("exam-aib").getByTestId("exam-coverage")).toHaveText("ベータ試験（AIB-C01）と同じ85問・170分");
  await expect(page.getByTestId("exam-joho1").getByTestId("exam-coverage")).toHaveCount(0);
  await expect(page.getByTestId("exam-bio").getByTestId("exam-coverage")).toHaveCount(0);
});
