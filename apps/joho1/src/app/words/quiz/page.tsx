/*
  /words/quiz：用語の4択クイズのページ（意味から用語を選ぶ・用語から意味を選ぶ）。
  外枠は src/components/words/TrainerPage.tsx、動きは WordTrainer.tsx、問題の作り方は packages/joho1-core/src/word-quiz.ts。
*/

import { TrainerPage } from "@/components/words/TrainerPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "情報Ⅰの用語4択クイズ",
  description:
    "共通テスト「情報Ⅰ」の用語を4択で確かめます。意味から用語を選ぶ・用語から意味を選ぶの2つの形。まちがえた用語はすぐにまた出ます。登録なし・無料。",
  path: "/words/quiz",
  withImage: true,
});

/** 4択クイズのページ */
export default function Page() {
  return <TrainerPage mode="quiz" title="用語の4択クイズ" lead="意味から用語を選ぶ・用語から意味を選ぶの2つの形があります。まちがえやすい用語が選択肢に入ります。" />;
}
