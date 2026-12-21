/*
  ================================================================
  転送用の Worker の入口（study-shiken-redirect。2026-12-20。docs/spec/23-path-migration.md）
  ================================================================
  wrangler.jsonc の routes で、移し終えた試験の古いサブドメイン（clf.study-shiken.com など）を、この Worker につないでいます。
  届いたリクエストを、新しい住所（study-shiken.com/clf/…）へ 301 で送ります。決まりは redirect.ts。

  ■ 例外
    /sw.js … 古い住所に残った Service Worker を片付ける中身を、200 で返す（redirect.ts の KILL_SWITCH_SW の説明）
    /__migrate … 基本情報・情報Ⅰ・生物の古い住所だけ、ゲストの記録を新しい住所へ渡す小さなページを、200 で返す
                 （2026-12-21 の PM-4。migrate.ts の説明）
    知らないホスト … 404（設定の誤りで、思わぬ住所へ送らないため）
*/

import { migrateResponse } from "./migrate";
import { KILL_SWITCH_SW, newLocationFor } from "./redirect";

export default {
  /**
   * リクエストを1つ受けて、転送の応答を返す。
   *
   * @param request 届いたリクエスト
   * @returns 301 の応答（/sw.js は片付けの中身、/__migrate は引き継ぎのページ、知らないホストは 404）
   */
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/sw.js") {
      return new Response(KILL_SWITCH_SW, {
        headers: {
          "content-type": "application/javascript; charset=utf-8",
          // 古い sw.js がブラウザや途中のサーバーに残らないようにする（すぐに片付けの中身に入れ替わるように）
          "cache-control": "no-cache, no-store, must-revalidate",
        },
      });
    }

    // ゲストの記録の引き継ぎのページ（基本情報・情報Ⅰ・生物の古い住所だけ。ほかのホストでは null なので、下の 301 へ進む）
    const migrate = migrateResponse(url);
    if (migrate) return migrate;

    const location = newLocationFor(url);
    if (!location) return new Response("Not Found", { status: 404 });
    return new Response(null, {
      status: 301,
      headers: {
        location,
        // 301 はブラウザが覚えて、次から直接新しい住所へ行く。途中のサーバーにも1日は取っておいてよいと知らせる
        "cache-control": "public, max-age=86400",
      },
    });
  },
};
