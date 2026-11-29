/*
  用語のページのX 用の画像（twitter:image）。Next.js の決まった名前のファイルで、このフォルダのページ（/words/<slug>）に自動で付きます。
  用語ごとに、用語の名前と読み・章とレクチャーを大きく出した画像を、ビルドのときに作ります（src/lib/word-og-image.tsx）。
  alt・size・contentType は Next.js がこのファイルから読むので、ほかのファイルからの再エクスポートにせず、ここに書きます。
*/

import { fieldName } from "@study-shiken/bio-core/fields";
import { findTerm, lectureName, TERMS } from "@study-shiken/bio-core/terms";

import { renderWordOgImage, WORD_OG_SIZE } from "@/lib/word-og-image";

export const alt = "生物基礎の用語のページ（スタディしけん 高校生物 演習）";
export const size = WORD_OG_SIZE;
export const contentType = "image/png";

/** ビルドのときに作る画像（すべての用語） */
export function generateStaticParams() {
  return TERMS.map((t) => ({ slug: t.slug }));
}

/**
 * 画像を作る。
 *
 * @param props.params URL の [slug] の値（Promise）
 */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const t = findTerm((await params).slug);
  if (!t) return renderWordOgImage({ name: "", sub: "", note: "" });
  return renderWordOgImage({ name: t.term, sub: t.reading, note: `第${t.field}章 ${fieldName(t.field)} ／ レクチャー${t.lec} ${lectureName(t.lec)}` });
}
