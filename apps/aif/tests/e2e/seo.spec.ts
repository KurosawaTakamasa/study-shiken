/*
  SEO（検索エンジンへの載せ方）の通し確認（2026-11-29 開発者の依頼「全てのページに対してSEO対策を万全に」）。

  1. sitemap.xml に載っているすべてのページが 200 で、次がそろっている
     題名（ほかのページと重ならない・幅の上限以内）・説明（重ならない・120字以内）・正規の URL（本番の URL で、そのページ自身）・
     og:title・og:description・og:url・og:image・twitter:card、見出し h1 が1つ、構造化データが JSON として読める、noindex でない
  2. 人ごとのページ（ログイン・マイページ・1問ずつ・見直し・オフライン）は noindex で、sitemap.xml に載っていない
  3. 知らない URL・知らない回は、本当に 404（HTTP の番号）を返す（200 のまま「見つかりません」と出す「ソフト 404」にしない）
  4. robots.txt が sitemap.xml の場所を伝え、SNS のカードの画像が 200 で返る

  ■ ページを開かずに HTML を読む理由
    ブラウザでページを開いて「タグが出るまで待つ」書き方だと、タグがないページで、出るのを待ち続けて時間切れになり、
    どのタグがないのかも分かりにくくなります。検索エンジンが読むのも、サーバーが返した最初の HTML なので、
    request.get で HTML を取り、その場で中を調べます（待たないので、ないときはすぐに分かる）。
*/
import { expect, test, type APIRequestContext } from "@playwright/test";

/** 本番の URL（src/lib/brand.ts の SITE_ORIGIN と同じ） */
const ORIGIN = "https://study-shiken.com/aif";
/** 検索結果の題名の幅の上限（src/lib/seo.ts の SEARCH_TITLE_MAX_WIDTH と同じ） */
const TITLE_MAX_WIDTH = 33;
/** 人ごとのページ（検索に載せない） */
const PRIVATE_PATHS = ["/login", "/mypage", "/single", "/offline", "/result/e2e-seo-check"];

/** 全角1・半角0.5で数えた幅（src/lib/seo.ts の titleWidth と同じ） */
function width(text: string): number {
  return [...text].reduce((n, ch) => n + (/[\x20-\x7e]/.test(ch) ? 0.5 : 1), 0);
}

/** HTML の文字参照（&amp; など）を元の文字に戻す（題名や説明に「&」などが入っていても比べられるように） */
function decode(text: string): string {
  return text.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;/g, "'");
}

/** <head> の中の <meta name|property="key" content="..."> の content を取り出す（なければ undefined） */
function meta(head: string, key: string): string | undefined {
  const m = head.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`));
  return m ? decode(m[1]) : undefined;
}

/** sitemap.xml に載っているページのパスの一覧 */
async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
  const res = await request.get("/aif/sitemap.xml");
  expect(res.status()).toBe(200);
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(ORIGIN, "") || "/");
}

test("sitemap.xml のすべてのページに、題名・説明・正規の URL・SNS のカード・h1 がそろい、重ならない", async ({ request }) => {
  test.setTimeout(180_000); // 60 ページほどを順に読むため
  const paths = await sitemapPaths(request);
  expect(paths.length).toBeGreaterThan(10);
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();

  for (const path of paths) {
    const res = await request.get(path === "/" ? "/aif" : `/aif${path}`); // 住所の頭 /aif を付けて開く（2026-12-21）
    expect(res.status(), path).toBe(200);
    const html = await res.text();
    const head = html.split("</head>")[0];

    const title = decode(head.match(/<title>([^<]*)<\/title>/)?.[1] ?? "");
    expect(title, `${path} の題名`).not.toBe("");
    expect(width(title), `${path} の題名の幅：${title}`).toBeLessThanOrEqual(TITLE_MAX_WIDTH);
    expect(titles.get(title), `題名が ${titles.get(title)} と同じ：${title}`).toBeUndefined();
    titles.set(title, path);

    const description = meta(head, "description") ?? "";
    expect(description, `${path} の説明`).not.toBe("");
    expect(description.length, `${path} の説明の長さ`).toBeLessThanOrEqual(120);
    expect(descriptions.get(description), `説明が ${descriptions.get(description)} と同じ（${path}）`).toBeUndefined();
    descriptions.set(description, path);

    /*
      トップだけは、Next.js が「https://study-shiken.com/aif」（最後の / なし）と書き、sitemap.xml は「…/」と書く。
      URL の決まりでは、ドメインのあとが空なのと「/」は同じ URL なので、最後の / をそろえてから比べる。
    */
    const canonical = head.match(/<link rel="canonical" href="([^"]*)"/)?.[1]?.replace(/\/$/, "");
    expect(canonical, `${path} の正規の URL`).toBe(`${ORIGIN}${path === "/" ? "" : path}`);
    expect(meta(head, "robots") ?? "", `${path} は検索に載せるページ`).not.toContain("noindex");

    expect(meta(head, "og:title"), `${path} の og:title`).toBeTruthy();
    expect(meta(head, "og:description"), `${path} の og:description`).toBeTruthy();
    expect(meta(head, "og:url")?.replace(/\/$/, ""), `${path} の og:url`).toBe(canonical);
    expect(meta(head, "og:image"), `${path} の og:image`).toMatch(/^https:\/\//);
    expect(meta(head, "twitter:card"), `${path} の twitter:card`).toBe("summary_large_image");

    expect((html.match(/<h1[\s>]/g) ?? []).length, `${path} の h1 の数`).toBe(1);
    // 構造化データ（JSON-LD）が JSON として読め、@context が schema.org
    for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) {
      const data = JSON.parse(m[1]) as Record<string, unknown>;
      expect(data["@context"], `${path} の構造化データ`).toBe("https://schema.org");
    }
  }
});

test("人ごとのページは noindex で、sitemap.xml に載っていない", async ({ request }) => {
  const paths = await sitemapPaths(request);
  for (const path of PRIVATE_PATHS) {
    expect(paths, `${path} が sitemap.xml にある`).not.toContain(path);
    const html = await (await request.get(`/aif${path}`)).text();
    expect(meta(html.split("</head>")[0], "robots") ?? "", `${path} の robots`).toContain("noindex");
  }
  // 見直し（/result/…）は1つも載せない
  expect(paths.some((p) => p.startsWith("/result/"))).toBe(false);
});

test("回の開始画面は noindex, follow で、sitemap.xml に載っていない（2026-12-13 の SEO の直し）", async ({ request }) => {
  const paths = await sitemapPaths(request);
  expect(paths.some((p) => p.startsWith("/sets/")), "回の開始画面が sitemap.xml にある").toBe(false);
  // 一覧（/mock）の最初の回のリンクを開き、robots を確かめる（回の ID をここに書き写さないため）
  const mock = await (await request.get("/aif/mock")).text();
  const setPath = mock.match(/href="(\/aif\/sets\/[^"]+)"/)?.[1]; // リンクには住所の頭 /aif が付いている
  expect(setPath, "/mock に回へのリンクがある").toBeTruthy();
  const head = (await (await request.get(setPath!)).text()).split("</head>")[0];
  expect(meta(head, "robots") ?? "", `${setPath} の robots`).toBe("noindex, follow");
});

test("知らない URL・知らない回・知らない記事は、HTTP の番号が 404（ソフト 404 にしない）", async ({ request }) => {
  /*
    知らない回（/sets/…）を 404 にするしくみ（src/app/sets/[setId]/page.tsx の ensureStatic）は、本番のビルドでだけ効く。
    開発サーバー（npm run dev）では 200 のまま「見つかりません」の画面になるので、本番の形（E2E_BASE_URL を指定したとき）だけ確かめる。
    例：npm run build && npx next start -p 4101 を動かしておいて、E2E_BASE_URL=http://localhost:4101 npx playwright test seo
  */
  const paths = ["/no-such-page", "/articles/no-such-article", ...(process.env.E2E_BASE_URL ? ["/sets/no-such-set"] : [])];
  for (const path of paths) {
    const res = await request.get(path === "/" ? "/aif" : `/aif${path}`); // 住所の頭 /aif を付けて開く（2026-12-21）
    expect(res.status(), path).toBe(404);
    expect(await res.text()).toContain("ページが見つかりません");
  }
});

test("robots.txt が sitemap.xml の場所を伝え、SNS のカードの画像が 200 で返る", async ({ request }) => {
  const robots = await (await request.get("/aif/robots.txt")).text();
  expect(robots).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
  for (const path of ["/opengraph-image", "/twitter-image"]) {
    const res = await request.get(path === "/" ? "/aif" : `/aif${path}`); // 住所の頭 /aif を付けて開く（2026-12-21）
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
  }
});
