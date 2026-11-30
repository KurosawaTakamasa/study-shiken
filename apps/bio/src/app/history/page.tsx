/*
  ================================================================
  /history：この端末の記録
  ================================================================
  解いた結果は、サーバーではなく、この端末（ブラウザ）の localStorage にだけ残しています（src/lib/history.ts）。
  中身は利用者ごとに違うので、検索には載せません（noindex）。一覧の部品はブラウザで動く HistoryView（回の記録）と、
  SingleRecordSection（1問ずつの記録。2026-11-30）です。1問ずつの記録の欄には、出してよい問題の一覧（ID・分野・テーマ。正解は入らない）を、
  このページ（サーバー）が作って渡します（「◯問中 ◯問を解いた」の総数と、間違えた問題のテーマ・分野を出すため）。
*/

import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { HistoryView } from "@/components/HistoryView";
import { SingleRecordSection } from "@/components/single/SingleRecordSection";
import { PageHeader } from "@/components/ui/Card";
import { loadSingleCatalog } from "@/lib/questions.server";
import { noindexMetadata } from "@/lib/seo";

/*
  人ごと（この端末ごと）の記録のページなので、検索には載せない（noindex。src/lib/seo.ts の noindexMetadata）。
  サーバーで作る HTML には記録がなく、だれが開いても中身のない同じページに見えるためです。
*/
export const metadata: Metadata = noindexMetadata({
  title: "この端末の記録",
  description: "高校生物 演習で解いた模擬試験・章別の練習の結果と、1問ずつ解いた記録を、この端末（ブラウザ）の中にだけ保存して見られるページです。",
});

/** この端末の記録のページ */
export default function HistoryPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "記録", href: "/history" }]} />
      <PageHeader
        title="この端末の記録"
        description="解いた結果は、この端末（ブラウザ）の中にだけ保存しています。サーバーには送っていないので、ほかの端末やブラウザからは見えません。ブラウザのサイトのデータを消すと、記録も消えます。"
      />
      <section aria-labelledby="single-record-title" className="mb-10">
        <h2 id="single-record-title" className="mb-2 text-lg font-bold text-navy">
          1問ずつの記録
        </h2>
        <SingleRecordSection catalog={loadSingleCatalog()} />
      </section>
      <section aria-labelledby="set-record-title">
        <h2 id="set-record-title" className="mb-2 text-lg font-bold text-navy">
          模擬試験・章別の練習の記録
        </h2>
        <HistoryView />
      </section>
    </main>
  );
}
