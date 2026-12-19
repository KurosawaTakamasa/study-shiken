/*
  ================================================================
  Proxy（各アプリの src/proxy.ts）で、答えのページ（/q/<ID>）を見る部分（S-2。5つの試験のサイトで共通）
  ================================================================
  Proxy ＝ ページを作る処理より前に動き、別の URL の中身を返したり、応答ヘッダーを足したりできるしくみ（Next.js 16）。
  答えのページについて、次の2つをします（基本情報の apps/fe/src/proxy.ts と同じ決まり）。

  1. 出せない ID（練習・模擬試験の問題の ID・ない ID・本番で確認前の問題）は、ページを作らせる前に 404 の画面を返す
     - ID を順に試して、セットの問題を前もって見られないようにするため（cert-ui/src/lib/sns.ts の説明）
     - Cloudflare Workers の上（OpenNext）では、知らない ID でページを作らせると、先に「200」が送られてしまい、
       あとで notFound() にしても 404 に変えられないため（基本情報で 2026-12-02 に確かめた。ソフト 404 になる）
  2. まだ解説が載っていない問題（配信の当日まで）は、「X-Robots-Tag: noindex, follow」を付けて検索に載せない
     - 問題文だけの「中身の薄いページ」が検索に増えると、サイト全体が後回しにされやすいため。
       配信の翌日に解説が載ったら、ビルドし直さなくても、見に来た日で自動で外れる

  正解・解説は読みません（本文と予定だけ。Proxy のプログラムに正解を入れないため）。
*/

import { NextResponse, type NextRequest } from "next/server";

import type { SnsContent } from "./sns";

/** まだ検索に出さない答えのページに付ける X-Robots-Tag の値（基本情報の SNS_UNPUBLISHED_X_ROBOTS_TAG と同じ） */
export const SNS_UNPUBLISHED_X_ROBOTS_TAG = "noindex, follow";

/**
 * 日本の今日の日付（"2026-12-07"）。UTC に9時間を足してから日付の部分を取り出す（日本は夏時間がないので、いつも9時間）。
 *
 * @param now 今の時刻
 */
export function jstToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * /q/<ID> へのリクエストを見て、応答を返す。/q/<ID> でなければ null（ほかの決まりに任せる）。
 *
 * @param request 届いたリクエスト
 * @param content その試験の配信の問題
 * @param notFoundPath どのページにも当たらない URL（その中身＝404 の画面を返す）
 * @param now 今の時刻（テスト用）
 * @returns 応答。/q/<ID> でなければ null
 */
export function snsProxyResponse(request: NextRequest, content: SnsContent, notFoundPath: string, now: Date = new Date()): NextResponse | null {
  /*
    "/q/sc-sns-0001" を "/" で分けると ["", "q", "sc-sns-0001"]。2つ目が道の種類、3つ目が ID。
    ID は英数字とハイフンだけなので、%XX の形を元に戻さずに、そのまま比べます（壊れた %XX でエラーにならないように）。
  */
  const [, kind = "", id = ""] = request.nextUrl.pathname.split("/");
  if (kind !== "q") return null;
  if (!content.getPublicBody(id)) {
    // 今の URL を写して道だけを替える（住所の頭〈basePath〉が付いたままになる。docs/spec/23-path-migration.md）
    const notFound = request.nextUrl.clone();
    notFound.pathname = notFoundPath;
    return NextResponse.rewrite(notFound);
  }
  const response = NextResponse.next();
  if (!content.isExplanationPublic(id, jstToday(now))) response.headers.set("X-Robots-Tag", SNS_UNPUBLISHED_X_ROBOTS_TAG);
  return response;
}
