/*
  ================================================================
  proxy.ts：知らない回の URL（/sets/<回の一覧にない ID>）を、ページを作る前に 404 へ回す（AWS AI の src/proxy.ts と同じ。AWS-8）
  ================================================================
  Proxy（Next.js 15 までは「middleware」と呼ばれていたもの）は、ページを作る処理より前に動き、
  リダイレクトしたり、別の URL の中身を返したり（rewrite）できるしくみです。src/ の中の proxy.ts という名前のファイルが、それになります
  （node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md）。

  ■ なぜ要るのか
    回のページ（src/app/sets/[setId]/page.tsx）は ensureStatic = "navigation"（ページを丸ごと前もって作る指定）にしてあり、
    知らない ID で開かれると、Next.js はその場で「前もって作る形」のページを作ろうとし、notFound() で本当の 404 を返します。
    ところが Cloudflare Workers の上（OpenNext）では、この「その場で前もって作る」処理が止まったまま返ってこず、
    Workers が要求を打ち切って 500（error code: 1101）になりました（2026-12-02 に AWS AI の dev で確かめた。ログには
    「Cache Components が、この実行環境の setTimeout では思ったとおりに動かないかもしれない」という Next.js の注意が出ていた）。
    OpenNext も「Cache Components にはまだ全部は対応していない」と言っています。
    そこで、回の一覧にない ID は、ページを作らせる前にここで止め、どのページにも当たらない URL の中身（404 の画面）を返します。
    回の一覧にある ID は、ビルドのときに作ったページがそのまま返るので、何もしません。

  ■ 速さと動く場所
    - matcher で /sets/<ID> だけに絞っています。ほかのページ・画像・JavaScript のファイルでは、Proxy は動きません。
    - やることは、回の一覧（content/sets/sets.json。ビルドのときに取り込む）に ID があるかを見るだけです。
      sets.json には回の ID と名前と問題の ID しか入っていません（正解・解説は入っていない）。
    - サーバーアクション（ゲストの出題・採点。src/app/actions.ts）も /sets/<ID> への POST で届くので、ここを通ります。
      回の一覧にある ID なら、そのまま通します（回の確かめは、サーバーアクションの中でも必ず行っている）。
*/

import { NextResponse, type NextRequest } from "next/server";

import { snsProxyResponse } from "@study-shiken/cert-ui/sns-proxy";

/*
  回の一覧（src/lib/sets.ts が content/sets/sets.json を取り込んだもの）。fs で読まずに import で取り込むのは、
  Workers にはディスクがなく、動いている最中にファイルを読めないため。
  ここでは問題文・正解の入ったファイルではなく、回の一覧だけのファイルを使います（Proxy のプログラムに、要らない正解を入れないため）。
*/
import { SETS } from "./lib/sets";
/*
  X の「今日の1問」の配信の問題（本文と予定だけ。正解・解説は入っていない。2026-12-06 の S-2）。
  答えのページ（/q/<ID>）で、出せない ID を 404 にし、配信の当日までは noindex を付けるのに使う（packages/cert-ui/src/lib/sns-proxy.ts）。
*/
import { SNS } from "./lib/sns";
/*
  用語集の slug の一覧（2026-12-06）。用語のページ（/glossary/<slug>）も、回のページと同じく丸ごと前もって作るページ
  （ensureStatic = "navigation"）なので、一覧にない slug は、ページを作らせる前に 404 の画面へ回す。
  slug・term・aliases だけの小さなファイルを使う（用語の中身の入った大きなファイルを、Proxy のプログラムに入れないため）。
*/
import { GLOSSARY_SLUGS } from "./lib/glossary-links";

/** 回の ID の集まり（Set ＝ 「中にあるか」をすばやく調べられる入れ物） */
const SET_IDS = new Set(SETS.map((s) => s.id));

/*
  知らない回のときに中身を返す URL。どのページにも当たらない URL なので、Next.js は 404 の画面（src/app/not-found.tsx）を、
  HTTP の番号 404 で返します（/no-such-page を開いたときと同じ）。
*/
const NOT_FOUND_PATH = "/__unknown-set";

/**
 * /sets/<ID> への要求ごとに動く関数。
 *
 * NextResponse.next() ＝ 「このまま、ふつうにページを作って返してください」という意味の応答。
 * NextResponse.rewrite(url) ＝ ブラウザの URL はそのままで、別の URL の中身を返す応答。
 *
 * @param request 届いた要求
 * @returns 知っている回ならそのまま、知らない回なら 404 の画面
 */
export function proxy(request: NextRequest): NextResponse {
  /*
    答えのページ（/q/<ID>。2026-12-06 の S-2）は、配信の問題の決まりで見る。練習・模擬試験の問題の ID・ない ID は 404 の画面、
    配信の当日までは「X-Robots-Tag: noindex, follow」（packages/cert-ui/src/lib/sns-proxy.ts）。/q でなければ null が返るので、下の回の決まりへ進む
  */
  const sns = snsProxyResponse(request, SNS, NOT_FOUND_PATH);
  if (sns) return sns;
  /*
    用語のページ（/glossary/<slug>）。"/glossary/aes" を "/" で分けると ["", "glossary", "aes"]。
    一覧にある slug ならそのまま、ない slug なら 404 の画面（下の回のページと同じ考え方）
  */
  const [, top, id = ""] = request.nextUrl.pathname.split("/");
  if (top === "glossary") {
    return GLOSSARY_SLUGS.has(id) ? NextResponse.next() : NextResponse.rewrite(notFoundUrl(request));
  }
  /*
    "/sets/sc-mock-01" を "/" で分けると ["", "sets", "sc-mock-01"]。3つ目が回の ID。
    回の ID は英数字とハイフンだけなので、%XX の形（URL の中の特別な字の書き方）を元に戻さずに、そのまま比べます
    （戻すと、壊れた %XX でエラーになるため）。
  */
  const setId = request.nextUrl.pathname.split("/")[2] ?? "";
  if (SET_IDS.has(setId)) return NextResponse.next();
  return NextResponse.rewrite(notFoundUrl(request));
}

/** Proxy を動かす URL（/sets/<ID> と /q/<ID> だけ。値は、ビルドのときに読めるよう、決まった文字で書く） */
export const config = {
  // /q/<ID> は答えのページ（S-2）。画像の /q/<ID>/x-image には合わない（:questionId は「/ を含まない1つの区切り」に合うため）
  // /glossary/:slug は用語のページ（2026-12-06）。一覧のページ /glossary には合わない（:slug の区切りがないため）
  matcher: ["/sets/:setId", "/q/:questionId", "/glossary/:slug"],
};

/**
 * 404 の画面の URL を作る。request.nextUrl.clone() で今の URL を写し、道だけを替える。
 * こうすると、住所の頭（basePath の "/sc"）が自動で付いたままになる（new URL(道, request.url) だと頭が落ち、
 * study-shiken.com/__unknown-set のような、入口のサイトの道になってしまう。docs/spec/23-path-migration.md）
 *
 * @param request 届いた要求
 * @returns 404 の画面の URL
 */
function notFoundUrl(request: NextRequest): URL {
  const url = request.nextUrl.clone();
  url.pathname = NOT_FOUND_PATH;
  return url;
}
