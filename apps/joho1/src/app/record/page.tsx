/*
  ================================================================
  /record：この端末に残っている記録（受けた回と得点）
  ================================================================
  記録はブラウザの localStorage にだけあり、サーバーにはありません（src/lib/use-guest-records.ts）。
  中身はブラウザ側の部品 GuestRecordList（回の記録）と SingleRecordSection（1問ずつの記録。2026-11-30）が読みます。
  1問ずつの記録の欄には、出してよい問題の一覧（ID・分野・題。正解は入らない）を、このページ（サーバー）が作って渡します
  （「◯問中 ◯問を解いた」の総数と、間違えた問題の題・分野を出すため）。
  利用者ごとに中身が違うページなので、公開したあとも検索には載せません（noindex）。sitemap.xml にも入れません。
*/

import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { GuestRecordList, LOCAL_NOTE } from "@/components/GuestRecordList";
import { SingleRecordSection } from "@/components/single/SingleRecordSection";
import { PageHeader } from "@/components/ui/Card";
import { loadSingleCatalog } from "@/lib/questions.server";

/*
  説明（description）も、このページ用の文にします。書かないと layout.tsx のサイトの説明がそのまま入り、
  トップページと同じ説明のページになるためです（検索には出さないページでも、SNS で共有されたときに出る）。
  正規の URL（canonical）は付けません。検索に出さない（noindex）ページなので、要らないためです。
*/
export const metadata: Metadata = {
  title: "この端末の記録",
  description: "この端末のブラウザに残っている、共通テスト「情報Ⅰ」の模擬試験・論点の練習の得点と、1問ずつ解いた記録です。",
  robots: { index: false, follow: false },
};

/** 記録のページ */
export default function RecordPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "記録", href: "/record" }]} />
      <PageHeader title="この端末の記録" description="1問ずつ解いた記録と、これまでに解いた回の得点です。" />
      {/* 「端末の中だけ」の説明は、ここに1回だけ書く（下の2つの欄には書かない。2026-11-30） */}
      <p className="mb-6 text-sm text-sub" data-testid="local-note">
        {LOCAL_NOTE}
      </p>
      <section aria-labelledby="single-record-title" className="mb-10">
        <h2 id="single-record-title" className="mb-2 text-lg font-bold text-navy">
          1問ずつの記録
        </h2>
        <SingleRecordSection catalog={loadSingleCatalog()} />
      </section>
      <section aria-labelledby="set-record-title">
        <h2 id="set-record-title" className="mb-2 text-lg font-bold text-navy">
          模擬試験・論点の練習の記録
        </h2>
        <p className="mb-2 text-sm text-sub">これまでに解いた回と得点です（新しい順）。</p>
        <GuestRecordList allowClear showNote={false} />
      </section>
    </main>
  );
}
