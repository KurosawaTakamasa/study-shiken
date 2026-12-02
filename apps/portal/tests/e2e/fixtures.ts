/*
  ================================================================
  E2E の共通の準備：テストごとに、別の「送り元の IP」を名乗る（Cloudflare 移行の CF-6。テストだけで使う）
  ================================================================
  各テストのファイルは、"@playwright/test" の代わりに、このファイルから test と expect を読み込みます。

  ■ なぜ要るのか
    手元の API のログインのしくみ（Better Auth）には、回数の制限があります（ログインは1分に10回、
    ログイン状態の確認など、そのほかの入口は1分に60回。apps/api/src/auth/index.ts の rateLimit）。
    回数は「送り元の IP（見出し cf-connecting-ip）× 入口」ごとに数えます。ところが手元の開発では、
    Cloudflare が cf-connecting-ip を付けないので、すべての要求が同じ1つの数（localhost）にまとめて数えられます。
    画面を開くたびにログイン状態の確認（/api/auth/get-session）を1回呼ぶので、E2E をまとめて動かすと
    （ほかのアプリの E2E を同時に動かすと、なおさら）すぐに上限に届き、ログインが 429 で断られてしまいます。
    そこで、テストごとに別の cf-connecting-ip を付けて、テストどうしで回数を分けます。

  ■ 本番では効かない
    画面の Worker（packages/ui/src/api/proxy.ts）は cf-connecting-ip をそのまま API へ渡しますが、
    本番では Cloudflare が、ブラウザから届いた値を本当の送り元の IP で上書きします。名乗った値で回数の制限をすり抜けることはできません。
    ここで使う IP は、試験用に取ってある範囲（198.18.0.0/15。インターネットでは使われない）の中から選びます。
*/
import { test as base } from "@playwright/test";

export { expect } from "@playwright/test";
export type { Page, Request } from "@playwright/test";

/**
 * テスト用の送り元の IP を1つ作る（198.18.x.y。テストごとに違う値になるよう、でたらめに選ぶ）。
 *
 * @returns IP のアドレス（文字列）
 */
export function testClientIp(): string {
  const n = () => Math.floor(Math.random() * 254) + 1;
  return `198.18.${n()}.${n()}`;
}

/*
  base.extend ＝ Playwright のテストの「準備（fixture）」を差しかえる書き方。
  page を使うテストでは、ページを渡す前に、そのページからのすべての要求に cf-connecting-ip を付ける設定をします。
  2つめの引数（provide）は、準備したものをテストに渡す関数です（Playwright の説明では use という名前ですが、
  React のフックの決まりを確かめる ESLint が「use」を React のフックとまちがえるので、別の名前にしています）。
*/
export const test = base.extend({
  page: async ({ page }, provide) => {
    /*
      手元（next dev）のときだけ付ける。Cloudflare の上の dev・本番に当てるとき（E2E_BASE_URL）は付けない。
      Cloudflare は、外から cf-connecting-ip を付けた要求を断る（Error 1000。2026-12-02 に dev で確かめた）。
      そもそも Cloudflare の上では、本当の送り元の IP が自動で入るので、付ける必要がない
    */
    if (!process.env.E2E_BASE_URL) await page.setExtraHTTPHeaders({ "cf-connecting-ip": testClientIp() });
    await provide(page);
  },
});
