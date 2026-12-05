/*
  ================================================================
  /mypage：入口のマイページ（勉強している試験ごとの状況。ログインした人だけ）（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  中身は本人ごとに違うので、サーバーでは作らず、ブラウザ側の部品 PortalMyPage が API の操作 getPortalOverview から読みます
  （CLAUDE.md の Next.js 16 の注意：利用者ごとのデータは "use cache" の中で読まない）。
  ここ（サーバー側）では、だれが見ても同じ見出しと説明だけを出します。

  幅は max-w-5xl（ヘッダーと同じ幅）。2026-12-05 の組み直しで、PC では試験の行を2列に並べるようにしたので、
  以前の max-w-3xl（本文を読むページの幅）から広げました（src/components/mypage/OverviewView.tsx の説明）。
  見出しの下の説明文も、同じ組み直しで外しました。中の見出し（今日のまとめ・試験ごとの状況）で何のページか分かるので、
  スマホで最初の画面に試験の行を多く入れることを優先したためです。

  検索から来ても本人の記録は見えず役に立たないので、検索に出さず（noindex）、sitemap.xml にも載せません。
*/

import { PortalMyPage } from "@/components/mypage/PortalMyPage";
import { RoundIconLink, TitleBar } from "@study-shiken/ui/MobileParts";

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
    <main className="mx-auto w-full max-w-5xl px-4 py-8 mob:pt-2">
      {/*
        スマホ・タブレットの見た目のときだけ出る、上に残るすりガラスの題の帯と、右上の歯車（アカウントの設定へ）。
        note のアプリのマイページの形（2026-12-06。packages/ui/src/MobileParts.tsx の TitleBar）。
      */}
      <TitleBar title="マイページ" action={<RoundIconLink href="/mypage/account" icon="gear" label="アカウントの設定" />} />
      {/* 見出し（h1）。スマホ・タブレットの見た目では、上の帯に題を出すので、見た目は隠して読み上げだけに残す（mob:sr-only） */}
      <div className="mob:sr-only">
        <PageHeader title="マイページ" />
      </div>
      <PortalMyPage />
    </main>
  );
}
