/*
  ================================================================
  /single：1問ずつのモード（2026-11-30 開発者の依頼「1問ずつ解いたものもマイページで正答率や間違った問題をもう一度解く」）
  ================================================================
  1問ずつ解いて、すぐに正解と解説を見られるモードです。出題範囲（分野）と出し方（おすすめ順・ランダム・未解答だけ・
  間違えた問題だけ）を選んで「開始する」を押すと始まり、「終了する」で、その回に解いた数・正答率・解いた問題の一覧を出します。
  画面の動きは、ブラウザで動く部品 SingleView（src/components/single/SingleView.tsx）にあります。

  ■ このページ（サーバーの部品）がすること
    出してよい問題の一覧（ID・分野・題。reviewed・published だけ）と、問題ごとの関係する用語を作って渡します。
    正解・解説は渡しません（解答のあとに、サーバーアクション gradeSingle がその1問の分だけ返す。CLAUDE.md のルール1）。
    どれもだれが見ても同じデータなので、ビルドのときに作るページ（静的なページ）になります。

  ■ 検索に載せない（noindex）・sitemap.xml に載せない
    条件を選んで解く「操作の画面」で、読む中身がないためです（記録・オフラインのページと同じ扱い）。
    記事やトップから、このページへリンクするのはかまいません（follow: true ＝ ページの中のリンクはたどってよい）。

  ■ <Suspense> で囲む理由
    SingleView は URL の ?order=（記録のページの「間違えた問題を解き直す」から来たとき）を読みます（useSearchParams）。
    ビルドのときには URL が決まらないので、このフックを使う部品は <Suspense> の中に置きます
    （node_modules/next/dist/docs の use-search-params.md。用語の覚える画面〈src/components/words/TrainerPage.tsx〉と同じ）。
*/

import type { Metadata } from "next";
import { Suspense } from "react";

import { wordsForTopics } from "@study-shiken/joho1-core/words";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SingleView } from "@/components/single/SingleView";
import { PageHeader } from "@/components/ui/Card";
import { loadBody, loadSingleCatalog } from "@/lib/questions.server";

/*
  題名は layout.tsx の template（「1問ずつ｜共通テスト 情報Ⅰ 模試｜スタディしけん」）を使います（記録のページと同じ）。
  説明も、このページ用の文にします（SNS で共有されたときに、トップと同じ説明にならないように）。
*/
export const metadata: Metadata = {
  title: "1問ずつ",
  description: "共通テスト「情報Ⅰ」の問題を1問ずつ解いて、すぐに正解と解説を確かめるページです。前に間違えた問題から解き直すこともできます。",
  robots: { index: false, follow: true },
};

/** 1問ずつのモードのページ */
export default function SinglePage() {
  const catalog = loadSingleCatalog();
  // 問題ごとの関係する用語（論点の用語を5つまで。slug と名前だけ。回の結果の画面と同じ作り方。src/app/sets/[setId]/page.tsx）
  const relatedWords = Object.fromEntries(
    catalog.map((c) => [c.id, wordsForTopics(loadBody(c.id).topics, 5).map((w) => ({ slug: w.slug, term: w.term }))]),
  );
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "1問ずつ", href: "/single" }]} />
      <PageHeader
        title="1問ずつ解く"
        description="出題範囲と出し方を選んで「開始する」を押すと、問題が1問ずつ出ます。1問解くごとに、正解と解説を確かめられます。「終了する」を押すと、解いた数と正答率、解いた問題の一覧が出ます。"
      />
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        <SingleView catalog={catalog} relatedWords={relatedWords} />
      </Suspense>
    </main>
  );
}
