/*
  /words/cards：用語をカードで覚えるページ（表に用語、めくると意味と例。「覚えた」「まだ」を選ぶ）。
  外枠は src/components/words/TrainerPage.tsx、動きは WordTrainer.tsx。
*/

import { TrainerPage } from "@/components/words/TrainerPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "情報Ⅰの用語をカードで覚える",
  description:
    "共通テスト「情報Ⅰ」の用語を、1枚ずつのカードで覚えます。表に用語、めくると意味と例。覚えた用語は1日・3日・7日と間をあけてまた出ます。登録なし・無料。",
  path: "/words/cards",
  withImage: true,
});

/** カードで覚えるページ */
export default function Page() {
  return <TrainerPage mode="cards" title="用語をカードで覚える" lead="表に用語、めくると意味と例が出ます。「覚えた」「まだ」を選ぶと、次に出す日が決まります。" />;
}
