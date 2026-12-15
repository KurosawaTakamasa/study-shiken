/*
  OGP 画像（og:image）。Next.js の決まった名前のファイル（opengraph-image）です。
  app/ の一番上に置くと、すべてのページで、この画像が使われます。図の中身は共有の部品（packages/cert-ui/src/lib/og-image.tsx）。
  下の alt・size・contentType は、Next.js がファイルを読んで値を取り出すので、ほかのファイルからの再エクスポートではなく、ここで書いています。
*/

import { OG_SIZE, renderOgImage } from "@study-shiken/cert-ui/og-image";

import { OG_TITLE_LINES, SITE } from "@/lib/site";

export const alt = SITE.ogImageAlt;
export const size = OG_SIZE;
export const contentType = "image/png";

/** 画像を作る（だれが見ても同じなので、ふだんはビルドのときに1回だけ作られる） */
export default async function Image() {
  return renderOgImage(SITE, OG_TITLE_LINES);
}
