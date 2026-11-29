/*
  論点のページの X 用の画像（twitter:image）。中身は同じ場所の opengraph-image.tsx と同じです。
  alt などの値は、Next.js がファイルを読んで取り出すので、ここにも書いています。
*/

import { OG_SIZE } from "@/lib/og-image";
import { topicsWithPage } from "@/lib/topic-pages";

import OgImage from "./opengraph-image";

export const alt = "共通テスト「情報Ⅰ」の論点の用語と練習";
export const size = OG_SIZE;
export const contentType = "image/png";

/** ビルドのときに作る画像（ページのあるすべての論点） */
export function generateStaticParams() {
  return topicsWithPage().map((t) => ({ id: t.id }));
}

/** 画像を作る（opengraph-image.tsx と同じもの） */
export default OgImage;
