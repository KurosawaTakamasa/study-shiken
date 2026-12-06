/*
  ================================================================
  /api/*：ブラウザからの API の呼び出しを、API の Worker（apps/api）へ取り次ぐ（G-6。ほかの試験のサイトと同じしくみ）
  ================================================================
  このサイトは、ログインなしで使え、記録は端末の中（localStorage）にだけあります。
  G-6 で、ログインしている人が「アカウントに保存（任意）」（記録のページ /record の欄）を使えるようにしたので、
  そのときだけ、ブラウザがいま開いているサイト（joho1.study-shiken.com）の /api/… を呼びます。
    /api/v1/<操作の名前> … 記録の保存・読み込み（getKyotsuRecords・saveKyotsuRecords。packages/ui/src/api/client.ts の callApi が呼ぶ）
    /api/auth/<入口>     … ログインしているかを確かめる（get-session。packages/ui/src/api/use-auth-status.ts）
  このファイルは、それを受け取って、共通の部品 proxyToApi（packages/ui/src/api/proxy.ts）に渡すだけです。
  どの道を取り次ぐか・どの見出し（ヘッダー）を渡すかの決まりは、すべて proxyToApi の中にあります
  （知らない道は 404。ブラウザから届いた見出しは、決まったものだけを渡す）。

  ■ なぜ、このサイトから呼ぶのか（Cookie と CORS）
    ログインの印（cookie）は、本番では .study-shiken.com の全部のサイトで共有されます（apps/api の COOKIE_DOMAIN）。
    入口のサイトでログインすれば、このサイトへの通信にも、ブラウザが自動で印を付けます。
    そして、ブラウザから見ると「同じサイト」への通信なので、ほかのサイトへの通信の決まり（CORS）を考えずに済みます。
    API の Worker はインターネットに口を開けていないので、このサイトの Worker が Service Binding（wrangler.jsonc の services の API）で取り次ぎます。

  ■ ファイルの名前の意味
    route.ts ＝ Next.js の Route Handler（画面ではなく、Request を受け取って Response を返す処理）を書くファイル。
    [...path] ＝ 「/api/ の下のどんな道でも」このファイルで受ける、という名前の決まり（catch-all。いくつ階層があってもよい）。

  ■ ログインの判定はここではしない
    だれが呼んでいるか・使ってよいかは、取り次いだ先の API が毎回確かめます（CLAUDE.md のルール2）。
    ここで判定すると、同じ判定が2か所にでき、食い違ったときに穴になるためです。

  ■ 手元の開発
    next dev では、手元の API（cd apps/api && npm run dev ＝ cf dev。http://localhost:8787）へ取り次ぎます。
    API を動かしていなければ、ログイン状態は「ゲスト」として扱われ、記録のページには案内だけが出ます（ほかの画面は今までどおり使える）。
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
 * POST の受け口（記録の保存・読み込みの操作）。
 *
 * @param request ブラウザから届いたリクエスト
 * @returns API の応答（そのまま）
 */
export async function POST(request: Request): Promise<Response> {
  return proxyToApi(request);
}
