/*
  論点のページの SNS 用の画像（og:image）。同じ場所のページ（/topics/<ID>）にだけ使われます。
  図の中身は src/lib/og-label-image.tsx（論点の名前にフォントにない字があるときは、そこで直す）。
  generateStaticParams で、ページのあるすべての論点の画像をビルドのときに作ります。
*/

import { areaName, findTopic } from "@study-shiken/joho1-core/topics";

import { OG_SIZE } from "@/lib/og-image";
import { renderLabelOgImage, topicOgTitle } from "@/lib/og-label-image";
import { shortTopicName, topicsWithPage } from "@/lib/topic-pages";

export const alt = "共通テスト「情報Ⅰ」の論点の用語と練習";
export const size = OG_SIZE;
export const contentType = "image/png";

/** ビルドのときに作る画像（ページのあるすべての論点） */
export function generateStaticParams() {
  return topicsWithPage().map((t) => ({ id: t.id }));
}

/**
 * 画像を作る。
 *
 * @param props.params URL の [id] の値（Promise）
 */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = findTopic(id);
  return renderLabelOgImage({
    kicker: "共通テスト 情報Ⅰ の論点",
    // 題名は、フォントを読んだあとで決める（名前に描けない字があれば ID で出すため。og-label-image.tsx）
    title: t ? (hasGlyph) => topicOgTitle(t.id, shortTopicName(t.name), hasGlyph) : "論点",
    sub: t ? `分野(${t.area}) ${areaName(t.area)}` : "",
  });
}
