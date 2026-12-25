/*
  入口のサイトの SEO の点検（2026-11-29。開発者の依頼「全てのページに対してSEO対策を万全に」）。
  決まりは src/lib/seo.ts の冒頭と docs/spec/10-multi-exam.md 9-10-1。
    1. 公開ページ（sitemap.xml に載っているページ）はどれも、title・description・canonical（本番の URL）・
       og:title・og:description・og:url・og:image があり、noindex が付いていない。h1 は1つだけ。JSON-LD は正しい JSON
    2. title・description は、ページどうしで重ならない
    3. 人ごとのページ（ログイン・マイページ・アカウントの設定）と /offline は noindex で、sitemap.xml に載っていない
    4. og:image の画像が 200 で返る
    5. 存在しない URL は 404 で、日本語の案内とトップへのリンクが出る

  ■ タグを「待たずに」読む理由
    expect(locator).toHaveAttribute(...) は、タグが出るまで待ち続けます。タグがないページでは時間切れまで待ってしまい、
    失敗の理由も分かりにくくなります。<head> のタグはサーバーが作る HTML に最初から入っているので、
    ページを開いたあとに、その場で読んで（evaluate）確かめます。
*/
// test・expect は、テストごとに別の送り元の IP を名乗る準備をしたもの（./fixtures.ts。手元の API の回数の制限のため）
import { expect, test, type Page } from "./fixtures";

/*
  dev（確かめ用）の Worker に当てているか。dev の組み立ては、どのページも noindex・robots.txt は Disallow にしてある
  （src/app/robots.ts。2026-12-02）ので、「検索に載せるページに noindex がない」の確かめは、dev では飛ばします
  （dev の noindex は tests/e2e/dev-site.spec.ts で確かめる）。
  dev の URL は https://study-shiken-<アプリ>-dev.<workers.dev の名前>。workers.dev の名前は個人の名前を含むので書かず、形で見分けます。
*/
const IS_DEV_SITE = /^https:\/\/study-shiken-[a-z0-9]+-dev\./.test(process.env.E2E_BASE_URL ?? "");

/** 本番のドメイン（canonical と sitemap.xml の URL の頭） */
const ORIGIN = "https://study-shiken.com";

/** 検索に出さないページ（sitemap.xml に載せない） */
const PRIVATE_PATHS = ["/login", "/mypage", "/mypage/account", "/offline"];

/** ページの <head> の SEO のタグと、h1 の数、JSON-LD を、その場で読む（待たない） */
async function readSeo(page: Page) {
  return page.evaluate(() => {
    const meta = (sel: string) => document.head.querySelector(sel)?.getAttribute("content") ?? null;
    return {
      titles: Array.from(document.querySelectorAll("head title")).map((t) => t.textContent ?? ""),
      description: meta('meta[name="description"]'),
      robots: meta('meta[name="robots"]'),
      canonical: document.head.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null,
      ogTitle: meta('meta[property="og:title"]'),
      ogDescription: meta('meta[property="og:description"]'),
      ogUrl: meta('meta[property="og:url"]'),
      ogImage: meta('meta[property="og:image"]'),
      twitterCard: meta('meta[name="twitter:card"]'),
      h1: document.querySelectorAll("h1").length,
      jsonLd: Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map((s) => s.textContent ?? ""),
    };
  });
}

/** sitemap.xml に載っているページのパス（"/"・"/about" など） */
async function sitemapPaths(page: Page): Promise<string[]> {
  const res = await page.request.get("/sitemap.xml");
  expect(res.ok()).toBe(true);
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
    expect(m[1].startsWith(ORIGIN)).toBe(true);
    return m[1].slice(ORIGIN.length) || "/";
  });
}

test("公開ページ：title・description・canonical・OG があり、h1 は1つ、JSON-LD は正しい JSON。題名と説明はページごとに違う", async ({ page }) => {
  test.skip(IS_DEV_SITE, "dev の Worker は、どのページも noindex にしてあるため（ファイル内の IS_DEV_SITE の説明）");
  const paths = await sitemapPaths(page);
  // 載せ忘れの確かめ：入口の公開ページ（トップ・運営者・規約・ポリシー）がすべて載っている
  expect(paths).toEqual(expect.arrayContaining(["/", "/sme", "/sme/articles", "/sme/articles/overview", "/about", "/legal/terms", "/legal/privacy"]));

  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const path of paths) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    const seo = await readSeo(page);
    expect(seo.titles, `${path} の title は1つ`).toHaveLength(1);
    expect(seo.titles[0].length, `${path} の title の長さ`).toBeLessThanOrEqual(32);
    expect(seo.description, `${path} の description`).toBeTruthy();
    expect(seo.description!.length, `${path} の description の長さ`).toBeLessThanOrEqual(120);
    expect(seo.canonical, `${path} の canonical`).toBe(path === "/" ? ORIGIN : `${ORIGIN}${path}`);
    expect(seo.robots ?? "", `${path} に noindex がない`).not.toContain("noindex");
    expect(seo.ogTitle && seo.ogDescription && seo.ogImage, `${path} の OG`).toBeTruthy();
    expect(seo.ogUrl, `${path} の og:url`).toBe(seo.canonical);
    expect(seo.twitterCard).toBe("summary_large_image");
    expect(seo.h1, `${path} の h1 の数`).toBe(1);
    for (const json of seo.jsonLd) expect(() => JSON.parse(json), `${path} の JSON-LD`).not.toThrow();
    titles.add(seo.titles[0]);
    descriptions.add(seo.description!);
  }
  expect(titles.size, "title が重なっていない").toBe(paths.length);
  expect(descriptions.size, "description が重なっていない").toBe(paths.length);
});

test("人ごとのページと /offline は noindex で、sitemap.xml に載っていない", async ({ page }) => {
  const paths = await sitemapPaths(page);
  for (const path of PRIVATE_PATHS) {
    expect(paths, `${path} は sitemap.xml に載せない`).not.toContain(path);
    await page.goto(path);
    const seo = await readSeo(page);
    expect(seo.robots ?? "", `${path} の robots`).toContain("noindex");
    // 説明は、トップの説明の使い回しではなく、そのページのもの
    expect(seo.description, `${path} の description`).toBeTruthy();
    expect(seo.description).not.toContain("模擬試験と練習問題を、無料で解ける学習サイトです");
  }
});

test("og:image の画像が 200 で返る", async ({ page }) => {
  await page.goto("/");
  const { ogImage } = await readSeo(page);
  // 画像の URL は本番のドメインで書かれているので、パスだけを取り出して、手元のサーバーに聞く
  const res = await page.request.get(new URL(ogImage!).pathname);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/png");
});

test("トップ以外の公開ページには、パンくず（画面と BreadcrumbList）がある", async ({ page }) => {
  for (const path of ["/about", "/legal/terms", "/legal/privacy"]) {
    await page.goto(path);
    await expect(page.getByRole("navigation", { name: "パンくず" }).getByRole("link", { name: "トップ" })).toHaveAttribute("href", "/");
    const types = (await readSeo(page)).jsonLd.map((j) => JSON.parse(j)["@type"]);
    expect(types, path).toContain("BreadcrumbList");
  }
});

test("存在しない URL は 404 で、日本語の案内とトップへのリンクが出る", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "ページが見つかりません" })).toBeVisible();
  await expect(page.getByRole("link", { name: "トップページへ" })).toHaveAttribute("href", "/");
  const seo = await readSeo(page);
  expect(seo.titles).toEqual(["ページが見つかりません｜スタディしけん"]);
  expect(seo.robots ?? "").toContain("noindex");
});
