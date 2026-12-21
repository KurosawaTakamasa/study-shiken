/*
  dev（確かめ用）の Worker が、検索に載らない形になっているかの通し確認（2026-12-02 の SEO の確認で足した）。
  dev へ出す組み立て（package.json の deploy:dev が NEXT_PUBLIC_SITE_ENV=dev を入れる）では、
    1. robots.txt が「Disallow: /」（どこも読まない）で、sitemap.xml を知らせない（src/app/robots.ts）
    2. ページの応答に「X-Robots-Tag: noindex, nofollow」が付く（next.config.ts の headers）
  になっていることを確かめます。dev の Worker に当てたとき（E2E_BASE_URL が https://study-shiken-<アプリ>-dev.…）だけ動きます。
  本番・手元では、robots.txt は今までどおり（読んでよい・sitemap を知らせる）で、ほかのテスト（seo.spec.ts など）が確かめています。
*/
import { expect, test } from "@playwright/test";

/** dev の Worker に当てているか（workers.dev の名前は個人の名前を含むので書かず、URL の形で見分ける） */
const IS_DEV_SITE = /^https:\/\/study-shiken-[a-z0-9]+-dev\./.test(process.env.E2E_BASE_URL ?? "");

test("dev の Worker：robots.txt は Disallow で、ページに X-Robots-Tag: noindex が付く", async ({ request }) => {
  test.skip(!IS_DEV_SITE, "dev の Worker に当てたときだけ確かめる（ファイル先頭の説明）");
  const robots = await (await request.get("/fe/robots.txt")).text();
  expect(robots).toContain("Disallow: /");
  expect(robots).not.toContain("Sitemap:");
  for (const path of ["/", "/mock", "/sets/mock-01"]) {
    const res = await request.get(path === "/" ? "/fe" : `/fe${path}`); // 住所の頭 /fe を付けて開く（2026-12-21）
    expect(res.headers()["x-robots-tag"] ?? "", path).toContain("noindex");
  }
});
