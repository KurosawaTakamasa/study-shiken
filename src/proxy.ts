/*
  ================================================================
  proxy.ts：ページを作る前に、届いたリクエストを見て応答に手を加える（Next.js 16 の Proxy）
  ================================================================
  Proxy（Next.js 15 までは「middleware」と呼ばれていたもの）は、ページを作る処理より前に動き、
  リダイレクトしたり、応答ヘッダーを足したりできるしくみです。src/ の中の proxy.ts という名前のファイルが、それになります
  （node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md）。

  このアプリで使っているのは、1つだけです。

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

  ■ 速さと動く場所
    - matcher で /q/<問題ID> だけに絞っています。ほかのページ・画像・JavaScript のファイルでは、Proxy は動きません。
    - やることは、配信の予定（content/sns/queue.json。ビルドのときに取り込む）と今日の日付を比べるだけです。
      ファイルや DB を読みに行かないので、ほとんど時間はかかりません（Proxy に遅い処理を書かない、という Next.js の決まりにも合う）。
    - Next.js 16 の Proxy は Node.js の上で動きます。Amplify Hosting では、ページを作るのと同じサーバー（コンピューティング）で動きます
      （Amplify Hosting は Next.js の middleware〈今の Proxy〉に対応している）。

  ■ 本文・正解は扱わない
    ここでは、配信の予定（いつ配信するか）だけを読みます。問題の本文・正解・解説には触れません。
*/

import { NextResponse, type NextRequest } from "next/server";

import queueJson from "../content/sns/queue.json";
import { jstDate } from "../shared/date";
import { isSnsPageIndexable, SNS_UNPUBLISHED_X_ROBOTS_TAG, snsQueueSchema } from "../shared/sns";

/*
  配信の予定（形を確かめたもの）。ファイルが読み込まれたときに1回だけ確かめます。
  queue.json を fs で読まずに import で取り込むのは、src/lib/sns-explanations.ts と同じく、
  ビルドのときの中身で固定され、どこで動かしても同じものを読めるようにするためです。
  （src/lib/sns-explanations.ts をそのまま使わないのは、あちらは import "server-only" で
   「ページを作るサーバーの部品」専用にしてあり、Proxy から読むためのものではないからです。）
*/
const SNS_QUEUE = snsQueueSchema.parse(queueJson);

/**
 * 問題ページ（/q/<問題ID>）へのリクエストごとに動く関数。
 * まだ解説が載っていない問題なら、応答に「X-Robots-Tag: noindex, follow」を足します。
 *
 * NextResponse.next() ＝ 「このまま、ふつうにページを作って返してください」という意味の応答。
 * その応答のヘッダーに書き足すと、ページの応答にそのヘッダーが付きます。
 *
 * @param request 届いたリクエスト
 * @returns ページをそのまま作る応答（必要なら noindex のヘッダー付き）
 */
export function proxy(request: NextRequest): NextResponse {
  const response = NextResponse.next();
  // "/q/sns-0001" を "/" で分けると ["", "q", "sns-0001"]。3つ目が問題ID
  const questionId = request.nextUrl.pathname.split("/")[2] ?? "";
  // 見に来た日の日本の日付で決める（ビルドの日ではない。ファイル先頭の説明）
  if (!isSnsPageIndexable(SNS_QUEUE, questionId, jstDate(new Date()))) {
    /*
      配信の予定にない ID（alg-0001 など。ページは 404 になる）にも付きますが、
      404 のページは検索に出ないうえ、ページ側でも noindex にしているので、困ることはありません。
    */
    response.headers.set("X-Robots-Tag", SNS_UNPUBLISHED_X_ROBOTS_TAG);
  }
  return response;
}

/*
  Proxy を動かす URL の決まり（matcher）。
  "/q/:questionId" は /q/sns-0001 には合いますが、一覧の /q や、画像の /q/sns-0001/x-image には合いません
  （:questionId は「/ を含まない1つの区切り」に合うため）。
  matcher は、ビルドのときに読み取れるよう、変数を使わずに直接書く決まりです。
*/
export const config = {
  matcher: "/q/:questionId",
};
