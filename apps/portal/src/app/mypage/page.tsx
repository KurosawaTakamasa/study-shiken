/*
  ================================================================
  /mypage：入口のマイページ（勉強している試験ごとの状況。ログインした人だけ）（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  中身は本人ごとに違うので、サーバーでは作らず、ブラウザ側の部品 PortalMyPage が API の操作 getPortalOverview から読みます
  （CLAUDE.md の Next.js 16 の注意：利用者ごとのデータは "use cache" の中で読まない）。
  ここ（サーバー側）では、だれが見ても同じ見出しと説明だけを出します。

  検索から来ても本人の記録は見えず役に立たないので、検索に出さず（noindex）、sitemap.xml にも載せません。
*/

import { PortalMyPage } from "@/components/mypage/PortalMyPage";
import { PageHeader } from "@/components/ui/Card";
import { privatePage } from "@/lib/seo";

// 検索に出さない（noindex。src/lib/seo.ts の privatePage）
export const metadata = privatePage("マイページ", "スタディしけんのマイページです。勉強している試験ごとの正答率や苦手な分野などの状況を、まとめて見られます。");

/**
 * マイページ。
 *
 * @returns 見出しと、ブラウザ側の部品 PortalMyPage
 */
export default function MyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader title="マイページ" description="勉強している試験ごとの状況です。くわしい成績や受験の履歴は、各試験のマイページで見られます。" />
      <PortalMyPage />
    </main>
  );
}
