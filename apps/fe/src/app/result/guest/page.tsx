/*
  ================================================================
  /result/guest：結果画面（ゲスト用。M1 の間はすべての人がここ）
  ================================================================
  採点結果は、解答画面が提出のあとに sessionStorage（そのタブを閉じると消える保存場所）に入れたものを、
  ブラウザ側の部品（ResultScreen）で読んで表示します（docs/spec/08-roadmap.md の M1）。
  サーバーには結果を保存していないので、このページ自体は中身のない「枠」だけを返します。

  M2 以降、ログインしている人の結果はサーバーに保存し、/result/[attemptId] で表示します。
*/

import { ResultScreen } from "@/components/result/ResultScreen";
import { privatePage } from "@/lib/seo";
import { setRefs } from "@/lib/sets";

// 結果は人ごとに違うので、検索に出さない（src/lib/seo.ts）
// 説明（description）もページごとに書く（2026-11-29 SEO の点検。書かないとトップページの説明が付くため。src/lib/seo.ts の privatePage）
export const metadata = privatePage("結果", "登録なしで解いた回の点数と、1問ずつの解説を確かめる画面です。");

export default function GuestResultPage() {
  return <ResultScreen sets={setRefs()} />;
}
