/*
  ================================================================
  /api/*：入口のサイトのブラウザからの API の呼び出しを、API の Worker（apps/api）へ取り次ぐ（Cloudflare 移行の CF-6）
  ================================================================
  ブラウザは、このサイトの /api/v1/<操作の名前>（例：/api/v1/getPortalOverview）と /api/auth/<入口>（ログインのしくみ）を呼びます。
  このファイルは、それを受け取って、共通の部品 proxyToApi（packages/ui/src/api/proxy.ts）に渡すだけです。
  どの道を取り次ぐか・どの見出し（ヘッダー）を渡すかは proxyToApi が決めます（知らない道は 404）。

  ■ route.ts（Route Handler）とは
    Next.js の app フォルダの中で、ページ（page.tsx）の代わりに「HTTP の要求に、決まった応答を返す関数」を置くファイルです。
    export した GET・POST という名前の関数が、それぞれのメソッドの要求で呼ばれます
    （node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md）。

  ■ [...path] とは
    「/api/ の下の、いくつ区切りがあっても合う」フォルダの名前です（キャッチオール。/api/v1/getPortalOverview も /api/auth/sign-in/email も合う）。
    区切りの中身は proxyToApi が request.url から読むので、ここでは params を使いません。

  ■ なぜ、ブラウザから API を直接呼ばないのか
    API の Worker はインターネットに口を開けていないので、画面の Worker からだけ呼べます。
    また「同じサイトへの通信」になるので、ログインの印（cookie）がそのまま送られます（くわしくは proxy.ts）。

  要求を受け取ってから応答を作るので、このファイルの応答は、ビルドのときには作られず、毎回その場で作られます。
*/

import { proxyToApi } from "@study-shiken/ui/api/proxy";

/**
 * GET の要求（ログインのしくみの「今ログインしているか」など）を取り次ぐ。
 *
 * @param request ブラウザから届いた要求
 * @returns API の応答
 */
export async function GET(request: Request): Promise<Response> {
  return proxyToApi(request);
}

/**
 * POST の要求（操作の呼び出し・ログイン・新規登録など）を取り次ぐ。
 *
 * @param request ブラウザから届いた要求
 * @returns API の応答（ログインの印の Set-Cookie を含む）
 */
export async function POST(request: Request): Promise<Response> {
  return proxyToApi(request);
}
