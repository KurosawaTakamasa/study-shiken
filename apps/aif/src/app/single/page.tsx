/*
  ================================================================
  /single：1問ずつのモード（2026-11-29。ログインした人だけ）
  ================================================================
  1問ずつ解いて、すぐに正解と解説を見られるモードです。まだ解いていない問題 → 前に間違えた問題 → 前に正解した問題、
  の順に出します（packages/aif-core/src/single.ts）。解いた記録は本人に結びつけて残すので、ログインが必要です。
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
        description="1問解くごとに、正解と解説を確かめられます。まだ解いていない問題、前に間違えた問題、前に正解した問題の順に出ます。分野で絞り込めます。"
      />
      <SingleView />
    </main>
  );
}
