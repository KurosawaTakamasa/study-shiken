/*
  章の用語の一覧のページのX 用の画像（twitter:image）。Next.js の決まった名前のファイルで、このフォルダのページ（/words/chapter/<番号>）に自動で付きます。
  章の名前と用語の数を大きく出した画像を、ビルドのときに作ります（src/lib/word-og-image.tsx）。
*/

import { FIELDS, fieldName } from "@study-shiken/bio-core/fields";
import { termsOfField } from "@study-shiken/bio-core/terms";

import { renderWordOgImage, WORD_OG_SIZE } from "@/lib/word-og-image";

export const alt = "生物基礎の章ごとの用語の一覧（スタディしけん 高校生物 演習）";
export const size = WORD_OG_SIZE;
export const contentType = "image/png";

/** ビルドのときに作る画像（6つの章） */
export function generateStaticParams() {
  return FIELDS.map((f) => ({ chapter: String(f.id) }));
}

/**
 * 画像を作る。
 *
 * @param props.params URL の [chapter] の値（Promise）
 */
export default async function Image({ params }: { params: Promise<{ chapter: string }> }) {
  const id = Number((await params).chapter);
  return renderWordOgImage({ name: `第${id}章 ${fieldName(id)}`, sub: `${termsOfField(id).length}語`, note: "意味・例・まちがえやすい用語／カードと4択クイズ" });
}
