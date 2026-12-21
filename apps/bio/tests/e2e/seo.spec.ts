/*
  SEO の点検（2026-11-29 開発者の依頼「全てのページに対してSEO対策を万全に」）。
  sitemap.xml に載っているすべてのページ（トップ・一覧・回・用語215語・章・記事）を1つずつ読み、次を確かめます。
    1. 題名（<title>）・説明（meta description）・正規の URL（canonical）があり、canonical が https://study-shiken.com/bio の
       そのページ自身を指す。題名と説明は、ページどうしで重ならない（同じだと、検索エンジンがページを見分けにくい）
    2. 検索に載せるページなので、noindex（meta と X-Robots-Tag のヘッダー）が付いていない
    3. SNS のカード（og:title・og:description・og:url・og:image・twitter:card）がある
    4. 見出し h1 がちょうど1つ
    5. 検索に載せないページ（記録・オフライン・カード・クイズ・1問ずつ）には noindex があり、sitemap.xml に載っていない
    6. ページの中のサイト内リンクが、すべて開ける（404 などにならない）

  1ページずつブラウザで開くと時間がかかるので、HTML を request で受け取り、文字として調べます
  （題名などは、サーバーが最初に返す HTML に入っている必要がある。検索エンジンが最初に読むのはそこだから）。
*/
import { expect, test } from "@playwright/test";

/*
  dev（確かめ用）の Worker に当てているか。dev の組み立ては、どのページも noindex・robots.txt は Disallow にしてある
  （src/app/robots.ts。2026-12-02）ので、「検索に載せるページに noindex がない」の確かめは、dev では飛ばします
  （dev の noindex は tests/e2e/dev-site.spec.ts で確かめる）。
  dev の URL は https://study-shiken-<アプリ>-dev.<workers.dev の名前>。workers.dev の名前は個人の名前を含むので書かず、形で見分けます。
*/
const IS_DEV_SITE = /^https:\/\/study-shiken-[a-z0-9]+-dev\./.test(process.env.E2E_BASE_URL ?? "");

/** 本番の URL（canonical・sitemap.xml の頭） */
const ORIGIN = "https://study-shiken.com/bio";

/** 検索に載せないページ（src/lib/seo.ts の noindexMetadata を使っているページ） */
const NOINDEX_PATHS = ["/history", "/offline", "/words/cards", "/words/quiz", "/single"]; // /single は条件を選んで解く操作の画面（2026-11-30）

/** HTML の文字の「&amp;」などを元の文字に戻す（題名・説明の比べ合わせに使う） */
const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

/**
 * <meta> の content を取り出す（なければ null）。
 *
 * @param html ページの HTML
 * @param attr "name" か "property"
 * @param key  "description"・"og:title" など
 */
function meta(html: string, attr: "name" | "property", key: string): string | null {
  const tag = html.match(new RegExp(`<meta[^>]*${attr}="${key}"[^>]*>`))?.[0];
  if (!tag) return null;
  return decode(tag.match(/content="([^"]*)"/)?.[1] ?? "");
}

test("SEO：sitemap.xml のすべてのページに題名・説明・正規の URL・SNS のカードがあり、noindex のページは sitemap にない", async ({ request }) => {
  test.skip(IS_DEV_SITE, "dev の Worker は、どのページも noindex にしてあるため（ファイル内の IS_DEV_SITE の説明）");
  test.setTimeout(600_000); // 240ページほどを順に読むため（開発サーバーでは、最初の1回にページの組み立てが入る）

  const sitemap = await (await request.get("/bio/sitemap.xml")).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(ORIGIN, "") || "/");
  expect(paths.length).toBeGreaterThan(200);

  // 5. noindex のページが sitemap に載っていない
  for (const p of NOINDEX_PATHS) expect(paths, p).not.toContain(p);

  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();
  const links = new Set<string>();

  for (const path of paths) {
    const res = await request.get(path === "/" ? "/bio" : `/bio${path}`); // 住所の頭 /bio を付けて開く（2026-12-21）
    expect(res.status(), path).toBe(200);
    const html = await res.text();

    // 1. 題名・説明・canonical
    const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "");
    const description = meta(html, "name", "description");
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    expect(title, path).not.toBe("");
    expect(description, path).toBeTruthy();
    expect([...(description ?? "")].length, `${path} の説明は120字まで`).toBeLessThanOrEqual(120);
    expect(canonical, path).toBe(path === "/" ? ORIGIN : `${ORIGIN}${path}`);
    expect(titles.get(title), `${path} の題名が ${titles.get(title)} と同じ`).toBeUndefined();
    expect(descriptions.get(description!), `${path} の説明が ${descriptions.get(description!)} と同じ`).toBeUndefined();
    titles.set(title, path);
    descriptions.set(description!, path);

    // 2. noindex が付いていない
    expect(meta(html, "name", "robots") ?? "", path).not.toMatch(/noindex/);
    expect(res.headers()["x-robots-tag"] ?? "", path).not.toContain("noindex");

    // 3. SNS のカード
    for (const key of ["og:title", "og:description", "og:url", "og:image"]) expect(meta(html, "property", key), `${path} ${key}`).toBeTruthy();
    expect(meta(html, "property", "og:url"), path).toBe(path === "/" ? ORIGIN : `${ORIGIN}${path}`);
    expect(meta(html, "name", "twitter:card"), path).toBe("summary_large_image");

    // 4. h1 は1つ
    expect((html.match(/<h1[\s>]/g) ?? []).length, `${path} の h1 の数`).toBe(1);

    // 6. のために、サイト内リンク（"/" から始まる href）を集める。# から後ろと ? から後ろは除く
    // リンクには住所の頭（/bio）が付いているので、外してから集める（sitemap の道と比べるため。2026-12-21）
    for (const m of html.matchAll(/<a[^>]*href="(\/[^"#?]*)/g)) links.add(decode(m[1]).replace(/^\/bio(?=\/|$)/, "") || "/");
  }

  // 5. 検索に載せないページには noindex がある
  for (const path of NOINDEX_PATHS) {
    const html = await (await request.get(path === "/" ? "/bio" : `/bio${path}`)).text(); // 住所の頭 /bio を付けて開く（2026-12-21）
    expect(meta(html, "name", "robots"), path).toMatch(/noindex/);
  }

  // 6. サイト内リンクが開ける
  for (const link of links) {
    if (paths.includes(link)) continue; // 上で 200 を確かめた
    const res = await request.get(link === "/" ? "/bio" : `/bio${link}`); // 住所の頭 /bio を付けて開く（2026-12-21）
    expect(res.status(), `リンク ${link}`).toBe(200);
  }
});

test("知らない URL・回・用語・章は、HTTP の番号が 404（ソフト 404 にしない。src/proxy.ts）", async ({ request }) => {
  for (const path of ["/no-such-page", "/sets/no-such-set", "/words/no-such-word", "/words/no-such-word/opengraph-image", "/words/chapter/99", "/articles/no-such-article"]) {
    const res = await request.get(`/bio${path}`); // 住所の頭 /bio を付けて開く（2026-12-21）
    expect(res.status(), path).toBe(404);
  }
});
