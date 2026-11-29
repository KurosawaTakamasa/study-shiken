/*
  用語のページの X 用の画像（twitter:image）。中身は同じ場所の opengraph-image.tsx と同じです。
  alt などの値は、Next.js がファイルを読んで取り出すので、再エクスポートではなく、ここにも書いています（src/app/twitter-image.tsx と同じ理由）。
*/

import { WORDS } from "@study-shiken/joho1-core/words";

import { OG_SIZE } from "@/lib/og-image";

import OgImage from "./opengraph-image";

export const alt = "共通テスト「情報Ⅰ」の用語の意味と例";
export const size = OG_SIZE;
export const contentType = "image/png";

/** ビルドのときに作る画像（すべての用語） */
export function generateStaticParams() {
  return WORDS.map((w) => ({ slug: w.slug }));
}

/** 画像を作る（opengraph-image.tsx と同じもの） */
export default OgImage;
