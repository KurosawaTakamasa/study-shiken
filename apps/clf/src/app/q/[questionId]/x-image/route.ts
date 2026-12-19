/*
  ================================================================
  /q/[questionId]/x-image：X の「今日の1問」の画像（PNG。S-2）
  ================================================================
  X に投稿する画像の URL です。API の Worker の定期実行（apps/api/src/scheduled/sns-daily-post.ts の夜の枠）が、
  ここから画像を取ってきて X に送ります。答えのページのカード（OGP）の画像にも使います。
  図の中身は共通の部品（packages/cert-ui/src/lib/sns-image.tsx）。正解・解説は入れません。

  route.ts は「Route Handler」という、ページ（HTML）ではなくデータ（ここでは画像）を返すためのファイルです。
  GET という名前の関数を書くと、その URL を開いたとき（GET リクエスト）に呼ばれます。

  ■ 配信の問題だけ
    練習・模擬試験の問題の ID や、ない ID は 404 にします。画像には問題文がそのまま入るので、ここを確かめないと、
    セットの問題を画像として前もって見られてしまうためです（決まりは packages/cert-ui/src/lib/sns.ts）。
*/

import { snsStaticParams } from "@study-shiken/cert-ui/sns";
import { renderSnsImage } from "@study-shiken/cert-ui/sns-image";

import { SITE } from "@/lib/site";
import { SNS } from "@/lib/sns";

/** ビルドのときに作っておく画像の一覧（だれが見ても同じなので、開くたびに作り直さない） */
export function generateStaticParams() {
  return snsStaticParams(SNS);
}

/**
 * 画像を返す。RouteContext<"…"> は Next.js 16 が自動で用意する型で、params（URL の値）は Promise です。
 */
export async function GET(_request: Request, { params }: RouteContext<"/q/[questionId]/x-image">) {
  const { questionId } = await params;
  const body = SNS.getPublicBody(questionId);
  if (!body) return new Response("Not Found", { status: 404 });
  // 下の帯には「study-shiken.com/clf」と出す（2026-12-20 に住所の頭の下へ移したので、host だけだと試験が分からない）
  return renderSnsImage(body, SITE.siteOrigin.replace(/^https?:\/\//, ""));
}
