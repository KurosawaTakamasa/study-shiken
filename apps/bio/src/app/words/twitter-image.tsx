/*
  用語の入口（/words）・カード・クイズのページのX 用の画像（twitter:image）。Next.js の決まった名前のファイルで、
  /words の下で、自分の画像を持たないページに自動で付きます（用語・章のページは、それぞれのフォルダの画像を使う）。
*/

import { TERMS } from "@study-shiken/bio-core/terms";

import { renderWordOgImage, WORD_OG_SIZE } from "@/lib/word-og-image";

export const alt = "生物基礎の用語をカードと4択クイズで覚える（スタディしけん 高校生物 演習）";
export const size = WORD_OG_SIZE;
export const contentType = "image/png";

/** 画像を作る（だれが見ても同じなので、ビルドのときに1回だけ作られる） */
export default async function Image() {
  return renderWordOgImage({ name: "用語を覚える", sub: `第1〜6章の${TERMS.length}語`, note: "カード・4択クイズ・間をあけたくり返し" });
}
