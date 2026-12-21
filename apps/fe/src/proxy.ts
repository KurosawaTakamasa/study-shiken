/*
  ================================================================
  proxy.ts：ページを作る前に、届いたリクエストを見て応答に手を加える（Next.js 16 の Proxy）
  ================================================================
  Proxy（Next.js 15 までは「middleware」と呼ばれていたもの）は、ページを作る処理より前に動き、
  リダイレクトしたり、応答ヘッダーを足したりできるしくみです。src/ の中の proxy.ts という名前のファイルが、それになります
  （node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md）。

  このアプリで使っているのは、次の2つです。
    1. まだ解説が載っていない「今日の1問」の問題ページに noindex を付ける（下の1つ目の ■）
    2. 知らない回・問題の URL（/sets/<一覧にない ID>・/q/<出せない ID>）と、形の違うシェアのカードの URL（/share/<形の違う ID>）を、
       ページを作る前に 404 へ回す（下の「知らない ID」の ■）

  ■ まだ解説が載っていない「今日の1問」の問題ページに、noindex を付ける（2026-11-21 の SEO の更新。開発者の決定）
    配信の当日まで（まだ配信していない問題も）の問題ページ（/q/sns-0001 など）は、問題文だけの「中身の薄いページ」です。
    Search Console で「検出 - インデックス未登録」「クロール済み - インデックス未登録」がたくさん出ていて、
    その多くがこのページでした。中身の薄いページが多いと、サイト全体の読みに来る回数（クロール）が後回しにされやすいので、
    解説が載る日（配信の翌日。shared/sns.ts の isSnsPageIndexable）になるまでは、
    「X-Robots-Tag: noindex, follow」という応答ヘッダーを付けて、検索結果に載せないでほしいと伝えます。
    （sitemap.xml からも外しています。src/app/sitemap.ts）

    X-Robots-Tag ＝ HTML の <meta name="robots"> と同じ意味を、HTTP の応答ヘッダーで伝える書き方です。
    Google などの検索エンジンは、どちらも同じように扱います。

  ■ なぜ、ページの metadata（<meta name="robots">）ではなく、Proxy の応答ヘッダーにしたのか
    検索に出すかどうかは「見に来た日」で変わります。ところが、問題ページは「問題文の部分をビルドのときに作っておき、
    解説の部分だけを見に来たときに作る」形です（src/app/q/[questionId]/page.tsx）。ほかの案と比べました。
    (a) generateMetadata（ページの題名などを作る関数）の中で connection() を呼び、見に来た日に robots を決める
        → metadata 全体（題名・説明・OGP）が「見に来たときに作るもの」になります。そうすると Next.js は、
          ふつうのブラウザや Googlebot には metadata を <head> ではなく、あとから <body> の終わりのほうに流し込みます
          （「ストリーミングの metadata」。generate-metadata.md）。Google は JavaScript を動かしたあとの画面で読むとしていますが、
          noindex のように「読むかどうか」を決める合図は、最初に届く HTML の <head> に確実にあるほうが安心です。
          題名まで遅れて届くのも、ページの表示によくありません。
    (b) Proxy で応答ヘッダーを付ける（この方法）
        → ヘッダーは HTML より先に届くので、JavaScript を動かさない検索エンジンにも確実に伝わります。
          ページの作り方（ビルドのときに作る部分・見に来たときに作る部分）には何も手を入れないので、表示の速さも変わりません。
          Proxy はリクエストのたびに「今日」で決めるので、ビルドし直さなくても、配信の翌日から自動で noindex が外れます。
    そこで (b) にしました。

  ■ 知らない ID を 404 へ回す（Cloudflare 移行のあとの SEO の直し。2026-12-02）
    回のページ（src/app/sets/[setId]/page.tsx）と問題ページ（src/app/q/[questionId]/page.tsx）は、
    generateStaticParams（ビルドのときに作るページの一覧）で知っている ID のページを全部作ってあります。
    Cloudflare Workers の上（OpenNext）で知らない ID の URL を開くと、Next.js の Partial Prerender（ページの外枠を先に送るしくみ）が
    先に「200 OK」の番号と外枠を送ってしまい、そのあとで notFound() になっても、番号を 404 に変えられませんでした
    （2026-12-02 の SEO の確認で、/sets/nope・/q/nope・/q/sns-9999 が 200）。中身は「見つかりません」で noindex も付いていますが、
    検索エンジンは番号を見て「ある（200）のに中身が薄いページ」と数えてしまいます（ソフト 404）。
    そこで、AWS AI・情報Ⅰのアプリの src/proxy.ts と同じく、一覧にない ID は、ページを作らせる前にここで止め、
    どのページにも当たらない URL の中身（404 の画面。src/app/not-found.tsx）を返します。
    一覧の決まりは、ページと同じにします（ずれていないことは proxy.test.ts で確かめる）。
      - 回 … 回の一覧（content/sets/sets.json）。src/lib/sets.ts の getAllSets と同じ。
             src/lib/sets.ts をそのまま使わないのは、あちらは import "server-only" で「ページを作るサーバーの部品」専用にしてあるため。
             sets.json には回の ID・名前・問題の ID しか入っていません（正解・解説は入っていない）。
      - 問題 … 公開の問題ページに出してよい問題（src/lib/sns-questions.ts の getPublicSnsBody。配信専用の問題の本文だけを見る。
               正解・解説〈src/lib/sns-keys.ts〉は読まない）。
      - シェアのカード（/share/<ID>）… カードは利用者がシェアするたびに作られ、データベースにあるので、ここでは一覧を持てません。
               そこで、ID の形（shared/share-card.ts の isShareId。ページが API に問い合わせる前に見ているのと同じ決まり）だけを見て、
               形の違う ID（/share/nope など）を 404 にします。形は合っているがカードがない・期限切れの ID は、今までどおり
               ページの側で「見つかりません」（noindex）になります（Proxy からデータベースに問い合わせると、見るたびに問い合わせが
               2回になるため、ここではしません）。
    サーバーアクション（ゲストの出題など）も /sets/<ID> への POST で届くので、ここを通ります。一覧にある ID なら、そのまま通します
    （回の確かめは、サーバーアクションの中でも必ず行っている）。

  ■ 速さと動く場所
    - matcher で /q/<問題ID>・/sets/<回の ID>・/share/<カードの ID> だけに絞っています。ほかのページ・画像・JavaScript のファイルでは、Proxy は動きません。
    - やることは、取り込み済みの一覧に ID があるかを見ることと、配信の予定（content/sns/queue.json。ビルドのときに取り込む）と今日の日付を比べることだけです。
      ファイルや DB を読みに行かないので、ほとんど時間はかかりません（Proxy に遅い処理を書かない、という Next.js の決まりにも合う）。
    - Next.js 16 の Proxy は Node.js の上で動きます。Amplify Hosting では、ページを作るのと同じサーバー（コンピューティング）で動きます
      （Amplify Hosting は Next.js の middleware〈今の Proxy〉に対応している）。

  ■ 本文・正解は扱わない
    ここでは、配信の予定（いつ配信するか）と、回の一覧・配信専用の問題の本文（あるか・公開してよい状態か）だけを読みます。
    正解・解説には触れません（CLAUDE.md の「絶対に守るルール」1。Proxy のプログラムに要らない正解を入れないため）。
*/

import { NextResponse, type NextRequest } from "next/server";

import setsJson from "../content/sets/sets.json";
import queueJson from "../content/sns/queue.json";
import { jstDate } from "../shared/date";
import { isSnsPageIndexable, SNS_UNPUBLISHED_X_ROBOTS_TAG, snsQueueSchema } from "../shared/sns";
import { isShareId } from "../shared/share-card";
import { setsFileSchema } from "../shared/types/set-schema";
import { allSnsQuestionIds, getPublicSnsBody } from "./lib/sns-questions";

/*
  配信の予定（形を確かめたもの）。ファイルが読み込まれたときに1回だけ確かめます。
  queue.json を fs で読まずに import で取り込むのは、src/lib/sns-explanations.ts と同じく、
  ビルドのときの中身で固定され、どこで動かしても同じものを読めるようにするためです。
  （src/lib/sns-explanations.ts をそのまま使わないのは、あちらは import "server-only" で
   「ページを作るサーバーの部品」専用にしてあり、Proxy から読むためのものではないからです。）
*/
const SNS_QUEUE = snsQueueSchema.parse(queueJson);

/** 回の ID の集まり（Set ＝ 「中にあるか」をすばやく調べられる入れ物）。getAllSets と同じ一覧 */
export const SET_IDS = new Set(setsFileSchema.parse(setsJson).sets.map((s) => s.id));

/** 公開の問題ページを出してよい問題の ID の集まり（ページの getPublicSnsBody と同じ決まり） */
export const PUBLIC_SNS_IDS = new Set(allSnsQuestionIds().filter((id) => getPublicSnsBody(id) !== undefined));

/*
  知らない ID のときに中身を返す URL。どのページにも当たらない URL なので、Next.js は 404 の画面（src/app/not-found.tsx）を、
  HTTP の番号 404 で返します（/no-such-page を開いたときと同じ）。
*/
const NOT_FOUND_PATH = "/__unknown-page";

/**
 * 問題ページ（/q/<問題ID>）・回のページ（/sets/<回の ID>）・シェアのページ（/share/<カードの ID>）へのリクエストごとに動く関数。
 * 知らない ID なら 404 の画面の中身を返し、まだ解説が載っていない問題なら、応答に「X-Robots-Tag: noindex, follow」を足します。
 *
 * NextResponse.next() ＝ 「このまま、ふつうにページを作って返してください」という意味の応答。
 * その応答のヘッダーに書き足すと、ページの応答にそのヘッダーが付きます。
 * NextResponse.rewrite(url) ＝ ブラウザの URL はそのままで、別の URL の中身を返す応答。
 *
 * @param request 届いたリクエスト
 * @returns ページをそのまま作る応答（必要なら noindex のヘッダー付き）か、404 の画面
 */
export function proxy(request: NextRequest): NextResponse {
  /*
    "/q/sns-0001" を "/" で分けると ["", "q", "sns-0001"]。2つ目が道の種類（q・sets・share）、3つ目が ID。
    ID は英数字とハイフンだけなので、%XX の形（URL の中の特別な字の書き方）を元に戻さずに、そのまま比べます
    （戻すと、壊れた %XX でエラーになるため）。
  */
  const [, kind = "", id = ""] = request.nextUrl.pathname.split("/");
  const known = kind === "sets" ? SET_IDS.has(id) : kind === "share" ? isShareId(id) : PUBLIC_SNS_IDS.has(id);
  // 知らない ID は、ページを作らせずに 404 の画面の中身を返す（ファイル先頭の「知らない ID」の説明）
  if (!known) {
    /*
      request.nextUrl.clone() で今の URL を写し、道だけを 404 の画面に替える。
      こうすると、住所の頭（basePath の "/fe"）が自動で付いたままになる（new URL(道, request.url) だと頭が落ち、
      study-shiken.com/__unknown-page という、入口のサイトの道になってしまう。docs/spec/23-path-migration.md）
    */
    const notFound = request.nextUrl.clone();
    notFound.pathname = NOT_FOUND_PATH;
    return NextResponse.rewrite(notFound);
  }
  // 回・シェアのページには、ほかに手を加えることはない
  if (kind !== "q") return NextResponse.next();

  const response = NextResponse.next();
  // 見に来た日の日本の日付で決める（ビルドの日ではない。ファイル先頭の説明）
  if (!isSnsPageIndexable(SNS_QUEUE, id, jstDate(new Date()))) {
    response.headers.set("X-Robots-Tag", SNS_UNPUBLISHED_X_ROBOTS_TAG);
  }
  return response;
}

/*
  Proxy を動かす URL の決まり（matcher）。
  "/q/:questionId" は /q/sns-0001 には合いますが、一覧の /q や、画像の /q/sns-0001/x-image には合いません
  （:questionId は「/ を含まない1つの区切り」に合うため）。画像の URL は、知らない ID ならもともと 404 になる（route.tsx の generateStaticParams）。
  "/sets/:setId"・"/share/:shareId" も同じく、ページの URL にだけ合います（シェアの画像 /share/…/image には合わない）。
  matcher は、ビルドのときに読み取れるよう、変数を使わずに直接書く決まりです。
*/
export const config = {
  matcher: ["/q/:questionId", "/sets/:setId", "/share/:shareId"],
};
