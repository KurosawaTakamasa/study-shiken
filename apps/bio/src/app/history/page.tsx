/*
  ================================================================
  /history：この端末の記録
  ================================================================
  解いた結果は、サーバーではなく、この端末（ブラウザ）の localStorage にだけ残しています（src/lib/history.ts）。
  中身は利用者ごとに違うので、検索には載せません（noindex）。一覧の部品はブラウザで動く HistoryView です。
*/

import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { HistoryView } from "@/components/HistoryView";
import { PageHeader } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "この端末の記録",
  robots: { index: false, follow: false },
};

/** この端末の記録のページ */
export default function HistoryPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "記録", href: "/history" }]} />
      <PageHeader
        title="この端末の記録"
        description="解いた結果は、この端末（ブラウザ）の中にだけ保存しています。サーバーには送っていないので、ほかの端末やブラウザからは見えません。ブラウザのサイトのデータを消すと、記録も消えます。"
      />
      <HistoryView />
    </main>
  );
}
