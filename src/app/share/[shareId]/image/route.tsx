/*
  ================================================================
  /share/[shareId]/image：結果カードの画像（PNG。M12）
  ================================================================
  シェアのページ（/share/<ID>）の OGP 画像と、結果画面の「画像を保存（Instagram 用）」で使う画像です。
  図の中身は src/lib/share-image.tsx にあります。

  route.tsx は「Route Handler」という、ページ（HTML）ではなくデータ（ここでは画像）を返すためのファイルです
  （src/app/q/[questionId]/x-image/route.tsx と同じ）。
  カードの ID はシェアのたびに作られるので、ビルドのときには作らず、開かれたときに作ります。
  ない ID・形の違う ID は 404 にします。
*/

import { getShareCard } from "@/lib/share-cards";
import { renderShareImage } from "@/lib/share-image";

/**
 * 画像を返す。
 * RouteContext<"…"> は Next.js 16 が自動で用意する型で、params（URL の値）は Promise です。
 */
export async function GET(_request: Request, { params }: RouteContext<"/share/[shareId]/image">) {
  const { shareId } = await params;
  const card = await getShareCard(shareId);
  if (!card) return new Response("Not Found", { status: 404 });
  return renderShareImage(card);
}
