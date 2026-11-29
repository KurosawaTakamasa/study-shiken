/*
  ================================================================
  /single：1問ずつのモード（2026-11-29。ログインした人だけ）
  ================================================================
  1問ずつ解いて、すぐに正解と解説を見られるモードです。出題範囲（分野）と出し方（おすすめ順・ランダム・未解答だけ・
  間違えた問題だけ。packages/aif-core/src/single.ts）を選んで「開始する」を押すと始まり、「終了する」で、
  その回に解いた数・正答率・解いた問題の一覧を出します（2026-11-29 に、この3つの段階の流れに作り直した）。
  解いた記録は本人に結びつけて残すので、ログインが必要です。
  中身は本人ごとに違うので、ブラウザ側の部品 SingleView が Lambda（getAifSingle・submitAifSingle）から読みます。
*/

import { SingleView } from "@/components/single/SingleView";
import { PageHeader } from "@/components/ui/Card";

// 中身はログインした人ごとに違う（ゲストにはログインの案内だけ）ので、検索には載せない
export const metadata = { title: "1問ずつ", robots: { index: false, follow: true } };

/** 1問ずつのモードのページ */
export default function SinglePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader
        title="1問ずつ"
        description="出題範囲と出し方を選んで「開始する」を押すと、問題が1問ずつ出ます。1問解くごとに、正解と解説を確かめられます。「終了する」を押すと、解いた数と正答率、解いた問題の一覧が出ます。"
      />
      <SingleView />
    </main>
  );
}
