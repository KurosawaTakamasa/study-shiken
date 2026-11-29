/*
  ================================================================
  /record：この端末に残っている記録（受けた回と得点）
  ================================================================
  記録はブラウザの localStorage にだけあり、サーバーにはありません（src/lib/use-guest-records.ts）。
  中身はブラウザ側の部品 GuestRecordList が読みます。
  利用者ごとに中身が違うページなので、公開したあとも検索には載せません（noindex）。sitemap.xml にも入れません。
*/

import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { GuestRecordList } from "@/components/GuestRecordList";
import { PageHeader } from "@/components/ui/Card";

export const metadata: Metadata = { title: "記録", robots: { index: false, follow: false } };

/** 記録のページ */
export default function RecordPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "記録", href: "/record" }]} />
      <PageHeader title="この端末の記録" description="これまでに解いた回と得点です（新しい順）。" />
      <GuestRecordList allowClear />
    </main>
  );
}
