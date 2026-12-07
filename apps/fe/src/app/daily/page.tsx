/*
  ================================================================
  /daily：今日のおすすめ問題（M11）
  ================================================================
  その日のおすすめの1問を解いて、すぐに正誤と解説を見る画面です（docs/spec/03-features.md 6章）。
  ログインした人には苦手な分野から、ゲストには模擬試験 第1〜3回の問題から日替わりで出します
  （選び方は shared/daily-question.ts）。SNS で配信している「今日の1問」（/q）とは別のものです。

  見出しと説明はサーバーで作り、問題を受け取って解く部分は、ブラウザ側の DailyScreen に任せます。

  ■ 検索結果に出さない（noindex）
    人や日によって中身が変わるページで、検索結果から来ても、検索したときと違う問題が出るためです。
    サイトマップにも入れません。
*/

import { DailyScreen } from "./DailyScreen";
import { PageHeader } from "@/components/ui/Card";
import { privatePage } from "@/lib/seo";

// 説明（description）もページごとに書く（2026-11-29 SEO の点検。書かないとトップページの説明が付くため。src/lib/seo.ts の privatePage）
export const metadata = privatePage("今日のおすすめ問題", "毎日1問、おすすめの問題を出します。解答するとすぐに正誤と解説が出ます。");

/** 今日のおすすめ問題のページ */
export default function DailyPage() {
  return (
    // data-focus-screen ＝ 問題を解く画面・結果の画面の印（暗い表示と下のタブバーを使わない。2026-12-06。packages/ui/src/mobile.css）
    // data-dark-ok ＝ 模試ではない練習の画面なので、暗い表示は選べる印（タブバーは出さないまま。2026-12-07 開発者の依頼）
    <main className="mx-auto w-full max-w-3xl px-4 py-8" data-focus-screen data-dark-ok>
      <PageHeader
        title="今日のおすすめ問題"
        description="毎日1問、おすすめの問題を出します。解答するとすぐに正誤と解説が出ます。"
      />
      <DailyScreen />
    </main>
  );
}
