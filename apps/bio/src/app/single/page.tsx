/*
  ================================================================
  /single：1問ずつのモード（2026-11-30 開発者の依頼「1問ずつ解いたものもマイページで正答率や間違った問題をもう一度解く」）
  ================================================================
  1問（共通テストの中問1つ）ずつ解いて、すぐに正解と解説を見られるモードです。出題範囲（分野）と出し方
  （おすすめ順・ランダム・未解答だけ・間違えた問題だけ）を選んで「開始する」を押すと始まり、
  「終了する」で、その回に解いた数・正答率・解いた問題の一覧を出します。
  画面の動きは、ブラウザで動く部品 SingleView（src/components/single/SingleView.tsx）にあります。

  ■ このページ（サーバーの部品）がすること
    出してよい問題の一覧（ID・分野・テーマ。reviewed・published だけ）を作って渡します。
    正解・解説は渡しません（解答のあとに、サーバーアクション gradeSingle がその1問の分だけ返す。CLAUDE.md のルール1）。
    だれが見ても同じデータなので、ビルドのときに作るページ（静的なページ）になります。

  ■ 検索に載せない（noindex）・sitemap.xml に載せない
    条件を選んで解く「操作の画面」で、読む中身がないためです（用語のカード・クイズのページと同じ扱い。src/lib/seo.ts の noindexMetadata）。
    記事やトップから、このページへリンクするのはかまいません（follow ＝ ページの中のリンクはたどってよい）。

  ■ <Suspense> で囲む理由
    SingleView は URL の ?order=（記録のページの「間違えた問題を解き直す」から来たとき）を読みます（useSearchParams）。
    ビルドのときには URL が決まらないので、このフックを使う部品は <Suspense> の中に置きます
    （node_modules/next/dist/docs の use-search-params.md）。
*/

import type { Metadata } from "next";
import { Suspense } from "react";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SingleView } from "@/components/single/SingleView";
import { PageHeader } from "@/components/ui/Card";
import { loadSingleCatalog } from "@/lib/questions.server";
import { noindexMetadata } from "@/lib/seo";

export const metadata: Metadata = noindexMetadata({
  title: "1問ずつ",
  description: "高校生物（生物基礎）の問題を1問ずつ解いて、すぐに正解と解説を確かめるページです。前に間違えた問題から解き直すこともできます。",
});

/** 1問ずつのモードのページ */
export default function SinglePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "1問ずつ", href: "/single" }]} />
      <PageHeader
        title="1問ずつ解く"
        description="出題範囲と出し方を選んで「開始する」を押すと、問題が1問ずつ出ます。1問解くごとに、正解と解説を確かめられます。「終了する」を押すと、解いた数と正答率、解いた問題の一覧が出ます。"
      />
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        <SingleView catalog={loadSingleCatalog()} />
      </Suspense>
    </main>
  );
}
