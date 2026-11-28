/*
  ================================================================
  /q/[questionId]/x-image：「今日の1問」の画像（PNG）
  ================================================================
  X に投稿する画像の URL です。投稿する Lambda（snsDailyPost）が、ここから画像を取ってきて X に送ります。
  問題ページのリンクを貼ったときのカード（OGP）の画像にも使います。図の中身は src/lib/sns-image.tsx にあります。

  route.tsx は「Route Handler」という、ページ（HTML）ではなくデータ（ここでは画像）を返すためのファイルです。
  GET という名前の関数を書くと、その URL を開いたとき（GET リクエスト）に呼ばれます。

  ■ 配信専用の問題だけ
    問題プールの問題（alg-0001 など）や、ない ID は 404 にします（src/lib/sns-questions.ts）。
    画像には問題文がそのまま入るので、ここを確かめないと、模擬試験・練習の問題を画像として見られてしまうためです。
*/

import { allSnsQuestionIds, getPublicSnsBody } from "@/lib/sns-questions";
import { renderSnsImage } from "@/lib/sns-image";

/*
  ビルドのときに作っておく画像の一覧（配信専用の問題の分）。
  画像は、だれが見ても同じなので、ビルドのときに作っておけます（開くたびに作り直さない）。
*/
export function generateStaticParams() {
  return allSnsQuestionIds().map((questionId) => ({ questionId }));
}

/**
 * 画像を返す。
 * RouteContext<"…"> は Next.js 16 が自動で用意する型で、params（URL の値）は Promise（あとで値が届く約束）です。
 */
export async function GET(_request: Request, { params }: RouteContext<"/q/[questionId]/x-image">) {
  const { questionId } = await params;
  const body = getPublicSnsBody(questionId);
  if (!body) return new Response("Not Found", { status: 404 });
  return renderSnsImage(body);
}
