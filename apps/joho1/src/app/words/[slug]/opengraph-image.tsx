/*
  用語のページの SNS 用の画像（og:image）。Next.js の決まった名前のファイル（opengraph-image）です。
  同じ場所のページ（/words/<slug>）にだけ使われ、サイト共通の画像（src/app/opengraph-image.tsx）の代わりになります。
  図の中身は src/lib/og-label-image.tsx。X 用の画像（twitter-image.tsx）もこのファイルの関数を使います。
  generateStaticParams で、すべての用語の画像をビルドのときに作ります（だれが見ても同じため）。
*/

import { findWord, WORDS } from "@study-shiken/joho1-core/words";

import { OG_SIZE } from "@/lib/og-image";
import { renderLabelOgImage } from "@/lib/og-label-image";

export const alt = "共通テスト「情報Ⅰ」の用語の意味と例";
export const size = OG_SIZE;
export const contentType = "image/png";

/** ビルドのときに作る画像（すべての用語） */
export function generateStaticParams() {
  return WORDS.map((w) => ({ slug: w.slug }));
}

/**
 * 画像を作る。
 *
 * @param props.params URL の [slug] の値（Promise）
 */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const w = findWord(slug);
  return renderLabelOgImage({
    kicker: "共通テスト 情報Ⅰ の用語",
    title: w ? `${w.term}とは` : "用語集",
    sub: w ? `読み：${w.reading}` : "",
  });
}
