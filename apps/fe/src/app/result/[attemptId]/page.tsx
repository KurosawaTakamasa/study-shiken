/*
  ================================================================
  /result/[attemptId]：ログインユーザーの結果画面
  ================================================================
  受験ID（attemptId）は提出のときにサーバーが作るランダムな値で、ビルドのときには分かりません。
  そのため、URL の値を読む部分を <Suspense> で囲みます（Cache Components の決まり）。

  画面の中身は、ゲストの結果画面と同じ部品（ResultScreen）です。
  記録は Attempt（本人だけが読める）にあり、他人の受験IDを開いても中身は見えません。
*/

import { Suspense } from "react";

import { ResultScreen } from "@/components/result/ResultScreen";
import { privatePage } from "@/lib/seo";
import { setRefs } from "@/lib/sets";

// 結果は人ごとに違うので、検索に出さない（src/lib/seo.ts）
// 説明（description）もページごとに書く（2026-11-29 SEO の点検。書かないとトップページの説明が付くため。src/lib/seo.ts の privatePage）
export const metadata = privatePage("結果", "解いた回の点数・分野ごとの正答率と、1問ずつの解説を確かめる画面です。");

export default function AttemptResultPage({ params }: PageProps<"/result/[attemptId]">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-sub">読み込んでいます…</p>}>
      {params.then(({ attemptId }) => (
        <ResultScreen attemptId={attemptId} sets={setRefs()} />
      ))}
    </Suspense>
  );
}
