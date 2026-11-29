/*
  ================================================================
  /mypage：マイページ（M9）
  ================================================================
  docs/spec/03-features.md の 4-2。受験日・受験の履歴・得点の推移・
  分野別の正答率・間違えた問題を、1つの画面にまとめて表示します。

  このファイルは「サーバーコンポーネント」（サーバーで HTML を作る部品）で、
  ページの題名（metadata）と見出しだけを受け持ちます。
  中身は人によって違う（ログイン状態・自分の成績）ので、
  ブラウザ側の部品（MyPageScreen）が、ログインしている本人の分だけを読みます。

  なぜ "use cache" を使わないか：
    "use cache" は「だれが見ても同じデータ」を使い回すしくみです。
    ここで成績をキャッシュすると、ある人の成績が別の人に表示されるおそれがあるため、
    利用者ごとのデータはブラウザ側で、本人のログイン情報を使って読みます（CLAUDE.md の注意）。
*/

import { MyPageScreen } from "./MyPageScreen";
import { PageHeader } from "@/components/ui/Card";
import { privatePage } from "@/lib/seo";
import { getSetsByMode } from "@/lib/sets";

// マイページは人ごとに違うので、検索に出さない（src/lib/seo.ts）
// 説明（description）もページごとに書く（2026-11-29 SEO の点検。書かないとトップページの説明が付くため。src/lib/seo.ts の privatePage）
export const metadata = privatePage("マイページ", "受験日までの日数や、これまでの成績を確かめられます。");

/** マイページ（見出しと、ブラウザ側の部品を並べるだけ） */
export default function MyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      {/* 画面の一番上の見出し（h1）と説明は、どの画面も共通の部品 PageHeader で出す（docs/design/guidelines.md） */}
      <PageHeader title="マイページ" description="受験日までの日数や、これまでの成績を確かめられます。" />
      {/*
        模擬試験の回の ID と名前（だれが見ても同じ）だけを渡す。「次にやること」で、まだ受けていない回を選ぶのに使う。
        成績（人ごとに違うもの）は、MyPageScreen がブラウザで本人の分だけを読む
      */}
      <MyPageScreen mockSets={getSetsByMode("mock").map((s) => ({ id: s.id, title: s.title }))} />
    </main>
  );
}
