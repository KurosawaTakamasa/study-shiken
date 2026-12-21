/*
  SEO（検索エンジンへの載せ方）の通し確認（2026-11-29 開発者の依頼「全てのページに対してSEO対策を万全に」）。
  AWS AI のアプリの同じテスト（apps/aif/tests/e2e/seo.spec.ts）と同じ確かめ方を、情報Ⅰのページに合わせたものです。

  1. sitemap.xml に載っているすべてのページ（回・用語・論点・記事を含めて300ページほど）が 200 で、次がそろっている
     題名（ほかのページと重ならない・幅の上限以内）・説明（重ならない・120字以内）・正規の URL（本番の URL で、そのページ自身）・
     og:title・og:description・og:url・og:image・twitter:card、見出し h1 が1つ、構造化データが JSON として読める、noindex でない
  2. どのページの中のリンク（/ から始まるもの）も、sitemap.xml にあるページか、記録のページを指す（リンク切れがない）
  3. 人ごとのページ（記録・オフライン）と操作の画面（1問ずつ）は noindex で、sitemap.xml に載っていない
  4. 知らない URL・知らない回・知らない用語・知らない論点は、本当に 404（HTTP の番号）を返す
     （200 のまま「見つかりません」と出す「ソフト 404」にしない。src/app/sets/[setId]/page.tsx の先頭の説明）
  5. robots.txt が sitemap.xml の場所を伝え、SNS のカードの画像が 200 で返る

  ■ ページを開かずに HTML を読む理由
    ブラウザでページを開いて「タグが出るまで待つ」書き方だと、タグがないページで、出るのを待ち続けて時間切れになり、
    どのタグがないのかも分かりにくくなります。検索エンジンが読むのも、サーバーが返した最初の HTML なので、
    request.get で HTML を取り、その場で中を調べます（待たないので、ないときはすぐに分かる）。
    User-Agent（どのソフトからの読み込みかを伝える名前）は、検索エンジンのロボット（Googlebot）の名前にします。
    Next.js は、ロボットには題名などのタグを必ず最初の HTML の <head> に入れて返すためです。
*/
import { expect, test, type APIRequestContext } from "@playwright/test";

/*
  dev（確かめ用）の Worker に当てているか。dev の組み立ては、どのページも noindex・robots.txt は Disallow にしてある
  （src/app/robots.ts。2026-12-02）ので、「検索に載せるページに noindex がない」の確かめは、dev では飛ばします
  （dev の noindex は tests/e2e/dev-site.spec.ts で確かめる）。
  dev の URL は https://study-shiken-<アプリ>-dev.<workers.dev の名前>。workers.dev の名前は個人の名前を含むので書かず、形で見分けます。
*/
const IS_DEV_SITE = /^https:\/\/study-shiken-[a-z0-9]+-dev\./.test(process.env.E2E_BASE_URL ?? "");

/** 本番の URL（src/lib/brand.ts の SITE_ORIGIN と同じ） */
const ORIGIN = "https://study-shiken.com/joho1";
/** 検索結果の題名の幅の上限（src/lib/seo.ts の SEARCH_TITLE_MAX_WIDTH と同じ） */
const TITLE_MAX_WIDTH = 33;
/** 人ごとのページ・検索に出さないページ（検索に載せない。sitemap.xml にも載せない） */
const PRIVATE_PATHS = ["/record", "/offline", "/single"]; // /single は条件を選んで解く操作の画面（2026-11-30）
/** 検索エンジンのロボットの名前（ファイル先頭の説明） */
const BOT_UA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
/** 一度に読むページの数（開発サーバーでも時間内に終わるよう、少しずつまとめて読む） */
const PARALLEL = 6;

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

/** ロボットの名前で HTML を読む */
async function getHtml(request: APIRequestContext, path: string) {
  // 住所の頭 /joho1 を付けて開く（2026-12-21。path は頭を外した道）
  const res = await request.get(path === "/" ? "/joho1" : `/joho1${path}`, { headers: { "user-agent": BOT_UA } });
  return { status: res.status(), html: await res.text() };
}

/** sitemap.xml に載っているページのパスの一覧 */
async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
  const res = await request.get("/joho1/sitemap.xml");
  expect(res.status()).toBe(200);
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(ORIGIN, "") || "/");
}

test("sitemap.xml のすべてのページに、題名・説明・正規の URL・SNS のカード・h1 がそろい、重ならず、リンク切れがない", async ({ request }) => {
  test.skip(IS_DEV_SITE, "dev の Worker は、どのページも noindex にしてあるため（ファイル内の IS_DEV_SITE の説明）");
  test.setTimeout(600_000); // 300 ページほどを読むため（開発サーバーでは、はじめて開くページを作るのに時間がかかる）
  const paths = await sitemapPaths(request);
  expect(paths.length).toBeGreaterThan(200);
  const known = new Set([...paths, ...PRIVATE_PATHS]);
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();

  for (let i = 0; i < paths.length; i += PARALLEL) {
    const batch = paths.slice(i, i + PARALLEL);
    const pages = await Promise.all(batch.map((p) => getHtml(request, p)));
    batch.forEach((path, j) => {
      const { status, html } = pages[j];
      expect(status, path).toBe(200);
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

      // トップの正規の URL は、Next.js が末尾の「/」を付けずに書く（https://study-shiken.com/joho1）。どちらも同じページを指す
      const canonical = head.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
      expect(canonical, `${path} の正規の URL`).toBe(path === "/" ? ORIGIN : `${ORIGIN}${path}`);
      expect(meta(head, "robots") ?? "", `${path} は検索に載せるページ`).not.toContain("noindex");

      expect(meta(head, "og:title"), `${path} の og:title`).toBeTruthy();
      expect(meta(head, "og:description"), `${path} の og:description`).toBeTruthy();
      expect(meta(head, "og:url"), `${path} の og:url`).toBe(canonical);
      // 画像の URL は、頭から書いた完全な URL（本番は https://study-shiken.com/joho1/…。開発サーバーでは http://localhost:… になる）
      expect(meta(head, "og:image"), `${path} の og:image`).toMatch(/^https?:\/\/[^/]+\/.*image/);
      expect(meta(head, "twitter:card"), `${path} の twitter:card`).toBe("summary_large_image");

      expect((html.match(/<h1[\s>]/g) ?? []).length, `${path} の h1 の数`).toBe(1);
      // 構造化データ（JSON-LD）が JSON として読め、@context が schema.org
      for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) {
        const data = JSON.parse(m[1]) as Record<string, unknown>;
        expect(data["@context"], `${path} の構造化データ`).toBe("https://schema.org");
      }
      // ページの中のリンク（サイトの中のもの）は、あるページを指す（?topic=… や #… は外して比べる）
      // リンクには住所の頭（/joho1）が付いているので、外してから sitemap の道と比べる（2026-12-21）
      for (const m of html.matchAll(/<a [^>]*href="(\/[^"]*)"/g)) {
        const to = m[1].replace(/^\/joho1(?=\/|$)/, "").replace(/[?#].*$/, "") || "/";
        expect(known.has(to), `${path} から ${m[1]} へのリンク切れ`).toBe(true);
      }
    });
  }
});

test("人ごとのページは noindex で、sitemap.xml に載っていない", async ({ request }) => {
  const paths = await sitemapPaths(request);
  for (const path of PRIVATE_PATHS) {
    expect(paths, `${path} が sitemap.xml にある`).not.toContain(path);
    const { html } = await getHtml(request, path);
    expect(meta(html.split("</head>")[0], "robots") ?? "", `${path} の robots`).toContain("noindex");
  }
});

test("知らない URL・知らない回・用語・論点は、HTTP の番号が 404（ソフト 404 にしない）", async ({ request }) => {
  for (const path of ["/no-such-page", "/sets/no-such-set", "/words/no-such-word", "/topics/Z99", "/articles/no-such-article"]) {
    const { status } = await getHtml(request, path);
    expect(status, path).toBe(404);
  }
});

test("robots.txt が sitemap.xml の場所を伝え、SNS のカードの画像が 200 で返る", async ({ request }) => {
  test.skip(IS_DEV_SITE, "dev の Worker は、どのページも noindex にしてあるため（ファイル内の IS_DEV_SITE の説明）");
  const robots = await (await request.get("/joho1/robots.txt")).text();
  expect(robots).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
  for (const path of ["/opengraph-image", "/twitter-image", "/words/array/opengraph-image", "/topics/P01/opengraph-image"]) {
    const res = await request.get(`/joho1${path}`); // 住所の頭 /joho1 を付けて開く（2026-12-21）
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
  }
});
