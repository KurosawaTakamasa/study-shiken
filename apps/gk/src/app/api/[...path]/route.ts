/*
  ================================================================
  /api/*：ブラウザからの API の呼び出しを、API の Worker（apps/api）へ取り次ぐ（Cloudflare 移行の CF-6）
  ================================================================
  ブラウザは、いま開いているサイト（aif.study-shiken.com）の /api/… を呼びます。
    /api/v1/<操作の名前> … 解答・提出・マイページなどの操作（packages/ui/src/api/client.ts の callApi が呼ぶ）
    /api/auth/<入口>     … ログインのしくみ（packages/ui/src/api/auth-client.ts が呼ぶ）
  このファイルは、それを受け取って、共通の部品 proxyToApi（packages/ui/src/api/proxy.ts）に渡すだけです。
  どの道を取り次ぐか・どの見出し（ヘッダー）を渡すかの決まりは、すべて proxyToApi の中にあります
  （知らない道は 404。ブラウザから届いた見出しは、決まったものだけを渡す）。

  ■ ファイルの名前の意味
    route.ts ＝ Next.js の Route Handler（画面ではなく、Request を受け取って Response を返す処理）を書くファイル。
    [...path] ＝ 「/api/ の下のどんな道でも」このファイルで受ける、という名前の決まり（catch-all。いくつ階層があってもよい）。

  ■ ログインの判定はここではしない
    だれが呼んでいるか・使ってよいかは、取り次いだ先の API が毎回確かめます（CLAUDE.md のルール2）。
    ここで判定すると、同じ判定が2か所にでき、食い違ったときに穴になるためです。

  ■ 手元の開発
    next dev では、手元の API（cd apps/api && npm run dev ＝ cf dev。http://localhost:8787）へ取り次ぎます。
*/

import { proxyToApi } from "@study-shiken/ui/api/proxy";

/**
 * GET の受け口（ログインのしくみの「今ログインしている人」を読む入口など）。
 *
 * @param request ブラウザから届いたリクエスト
 * @returns API の応答（そのまま）
 */
export async function GET(request: Request): Promise<Response> {
  return proxyToApi(request);
}

/**
 * POST の受け口（操作の呼び出し・ログイン・新規登録など）。
 *
 * @param request ブラウザから届いたリクエスト
 * @returns API の応答（ログインの印の Set-Cookie も含めて、そのまま）
 */
export async function POST(request: Request): Promise<Response> {
  return proxyToApi(request);
}
