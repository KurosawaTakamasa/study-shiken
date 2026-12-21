/*
  ================================================================
  検索エンジン向けの設定（SEO）の点検（2026-11-29 開発者の依頼「全てのページに対してSEO対策を万全に」）
  ================================================================
  sitemap.xml に載っている「検索に出したいページ」と、検索に出さないページ（ログイン・マイページ・結果など）を
  1ページずつ開き、次のことを確かめます。
    1. 検索に出したいページ（sitemap.xml に載っているもの）
       - 題名（<title>）と説明（<meta name="description">）がある。説明は 120 字以内（src/lib/seo.ts の SEO_DESCRIPTION_MAX_LENGTH）
       - 正規の URL（canonical）が、本番の URL（https://study-shiken.com/fe/…）でそのページを指している
       - noindex が付いていない（<meta name="robots"> にも、応答ヘッダーの X-Robots-Tag にも）
       - 題名と説明が、ほかのページと重なっていない
    2. 検索に出さないページ
       - noindex が付いている
       - sitemap.xml に載っていない（noindex のページを sitemap に入れると、検索エンジンに食い違った合図を送ってしまう）

  ■ ブラウザで画面を開かず、HTML を直接読む理由
    以前、メタタグのないページで「タグが出るのを待つ」書き方をして、タグが出ないまま待ち続け、時間切れになったことがありました。
    ここでは request.get（ブラウザを使わず、サーバーから HTML を1回だけ受け取る）で HTML の文字を読み、その中を探します。
    タグがなければ待たずにすぐ失敗するので、どのページで何が足りないかがすぐ分かります。
    検索エンジンも、まず届いた HTML を読むので、それと同じものを確かめることにもなります。

  ゲストのままで確かめられるので、テスト用の利用者は使いません。
*/
import { expect, test, type APIRequestContext } from "@playwright/test";

import { SEO_HOME_DESCRIPTION, SITE_ORIGIN } from "../../shared/brand";
import { SEO_DESCRIPTION_MAX_LENGTH } from "../../src/lib/seo";

/*
  dev（確かめ用）の Worker に当てているか。dev の組み立ては、どのページも noindex・robots.txt は Disallow にしてある
  （src/app/robots.ts。2026-12-02）ので、「検索に載せるページに noindex がない」の確かめは、dev では飛ばします
  （dev の noindex は tests/e2e/dev-site.spec.ts で確かめる）。
  dev の URL は https://study-shiken-<アプリ>-dev.<workers.dev の名前>。workers.dev の名前は個人の名前を含むので書かず、形で見分けます。
*/
const IS_DEV_SITE = /^https:\/\/study-shiken-[a-z0-9]+-dev\./.test(process.env.E2E_BASE_URL ?? "");

/** 検索に出さないページ（人ごとに中身が違う・検索から来ても役に立たないページ。src/lib/seo.ts の NOINDEX と NOINDEX_FOLLOW） */
const NOINDEX_PATHS = [
  "/login",
  "/mypage",
  "/mypage/delete",
  "/account-deleted",
  "/offline",
  "/daily",
  "/result/guest",
  "/result/seo-check", // 結果のページ（ID は何でもよい。中身はブラウザで読むので、HTML の設定だけを見る）
  "/exam/seo-check", // 解答中の画面（同じ）
  "/sets/mock-01", // セットの開始画面（noindex, follow。2026-11-21 の決定）
];

/** ページの HTML から読み取った、検索エンジン向けの設定 */
type HeadInfo = {
  status: number;
  title: string | null;
  description: string | null;
  canonical: string | null;
  robots: string | null;
  xRobotsTag: string | null;
};

/**
 * HTML の中の文字の置き換え（&amp; など）を、もとの文字に戻す。
 * 題名や説明に「&」や「"」があると、HTML の中では &amp; や &quot; と書かれているためです。
 *
 * @param s HTML の中の文字
 * @returns もとの文字
 */
function decodeEntities(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

/**
 * 1つのタグの文字（例：<meta name="description" content="…"/>）から、属性の値を取り出す。
 *
 * @param tag タグの文字
 * @param name 属性の名前
 * @returns 属性の値（ないときは null）
 */
function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? decodeEntities(m[1]) : null;
}

/**
 * ページの HTML を受け取り、題名・説明・正規の URL・robots を読み取る。
 *
 * @param request Playwright の、ブラウザを使わずに HTTP で読むための道具
 * @param path ページのパス（例："/mock"）
 * @returns 読み取った設定
 */
async function readHead(request: APIRequestContext, path: string): Promise<HeadInfo> {
  const res = await request.get(path === "/" ? "/fe" : `/fe${path}`); // 住所の頭 /fe を付けて開く（2026-12-21）
  const html = await res.text();
  // <meta …> と <link …> のタグを全部取り出し、その中から目的のものを探す（属性の並び順に左右されないように）
  const metas = html.match(/<meta\s[^>]*>/g) ?? [];
  const links = html.match(/<link\s[^>]*>/g) ?? [];
  const metaContent = (name: string) => {
    const tag = metas.find((t) => attr(t, "name") === name);
    return tag ? attr(tag, "content") : null;
  };
  const canonicalTag = links.find((t) => attr(t, "rel") === "canonical");
  const titleMatch = html.match(/<title>([^<]*)<\/title>/);
  return {
    status: res.status(),
    title: titleMatch ? decodeEntities(titleMatch[1]) : null,
    description: metaContent("description"),
    canonical: canonicalTag ? attr(canonicalTag, "href") : null,
    robots: metaContent("robots"),
    xRobotsTag: res.headers()["x-robots-tag"] ?? null,
  };
}

/**
 * sitemap.xml に載っているページのパスの一覧を読む。
 *
 * @param request HTTP で読むための道具
 * @returns パスの一覧（例：["/", "/mock", …]）
 */
async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
  const xml = await (await request.get("/fe/sitemap.xml")).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE_ORIGIN, "") || "/");
}

test("sitemap.xml のページは、題名・説明・正規の URL があり、noindex ではなく、題名と説明がほかと重ならない", async ({
  request,
}) => {
  test.skip(IS_DEV_SITE, "dev の Worker は、どのページも noindex にしてあるため（ファイル内の IS_DEV_SITE の説明）");
  test.setTimeout(180_000); // 40 ページほどを順に読むので、ふつうの1分より長くする
  const paths = await sitemapPaths(request);
  expect(paths.length).toBeGreaterThan(20);
  // どのページも本番の URL で載っている（dev のサイトで見ても、sitemap の URL は本番のもの）
  expect(paths.every((p) => p.startsWith("/"))).toBe(true);

  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();
  for (const path of paths) {
    const head = await readHead(request, path);
    // 失敗したときに、どのページの何が足りないかが分かるよう、[パス, 値] の形で比べる
    expect([path, head.status]).toEqual([path, 200]);
    expect([path, Boolean(head.title)]).toEqual([path, true]);
    expect([path, Boolean(head.description)]).toEqual([path, true]);
    expect([path, (head.description ?? "").length <= SEO_DESCRIPTION_MAX_LENGTH], head.description ?? "").toEqual([
      path,
      true,
    ]);
    // 正規の URL：トップは「https://study-shiken.com/fe」（末尾の / なし）、ほかは「https://study-shiken.com/fe/mock」の形
    expect([path, head.canonical]).toEqual([path, path === "/" ? SITE_ORIGIN : `${SITE_ORIGIN}${path}`]);
    expect([path, head.robots ?? ""]).not.toEqual([path, expect.stringContaining("noindex")]);
    expect([path, head.xRobotsTag ?? ""]).not.toEqual([path, expect.stringContaining("noindex")]);

    const sameTitle = titles.get(head.title ?? "");
    expect([path, sameTitle], `題名が ${sameTitle} と同じ`).toEqual([path, undefined]);
    titles.set(head.title ?? "", path);
    const sameDescription = descriptions.get(head.description ?? "");
    expect([path, sameDescription], `説明が ${sameDescription} と同じ`).toEqual([path, undefined]);
    descriptions.set(head.description ?? "", path);
  }
});

test("検索に出さないページは noindex で、sitemap.xml に載っていない", async ({ request }) => {
  const inSitemap = new Set(await sitemapPaths(request));
  for (const path of NOINDEX_PATHS) {
    const head = await readHead(request, path);
    expect([path, `${head.robots ?? ""} ${head.xRobotsTag ?? ""}`]).toEqual([path, expect.stringContaining("noindex")]);
    // 説明はトップページのものではなく、そのページのもの（2026-11-29 から。src/lib/seo.ts の privatePage）
    expect([path, Boolean(head.description)]).toEqual([path, true]);
    expect([path, head.description]).not.toEqual([path, SEO_HOME_DESCRIPTION]);
    expect([path, inSitemap.has(path)]).toEqual([path, false]);
  }
});

test("知らない回・問題・形の違うシェアのカードは、HTTP の番号が 404（ソフト 404 にしない。src/proxy.ts）", async ({ request }) => {
  for (const path of ["/no-such-page", "/sets/no-such-set", "/q/no-such-question", "/q/sns-9999", "/share/no-such-card", "/articles/no-such-article"]) {
    const res = await request.get(`/fe${path}`); // 住所の頭 /fe を付けて開く（2026-12-21）
    expect(res.status(), path).toBe(404);
  }
});
