/*
  X（旧 Twitter）のカードの画像（twitter:image）。Next.js の決まった名前のファイル（twitter-image）です。
  X は og:image も読めますが、twitter:image を明示しておくと、X のカードで確実にこの画像が使われます。
  画像は OGP と同じもの（src/lib/og-image.tsx（AWS AI 用））。カードの種類（summary_large_image）は src/app/layout.tsx で決めています。
*/

import { OG_ALT, OG_SIZE, renderOgImage } from "@/lib/og-image";

export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

/**
 * 画像を作る（だれが見ても同じなので、ふだんはビルドのときに1回だけ作られる）。
 * 作り置きが消えたときは、Workers の上で作り直す（フォントの読み方は src/lib/og-image.tsx の先頭）。
 */
export default async function Image() {
  return renderOgImage();
}
