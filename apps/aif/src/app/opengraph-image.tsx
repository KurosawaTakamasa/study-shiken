/*
  OGP 画像（og:image）。Next.js の決まった名前のファイル（opengraph-image）です。
  app/ の一番上に置くと、自分の画像を持たないすべてのページで、この画像が使われます。
  Next.js が <meta property="og:image" …>（URL・大きさ・種類・代わりの文）を <head> に自動で書きます。
  図の中身は src/lib/og-image.tsx（AWS AI 用） にあります（X 用の twitter-image.tsx と共通）。

  下の alt・size・contentType は、Next.js が og:image:alt・og:image:width/height・og:image:type に使う値です。
  Next.js がファイルを読んで値を取り出すので、ほかのファイルからの再エクスポートではなく、ここで書いています。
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
