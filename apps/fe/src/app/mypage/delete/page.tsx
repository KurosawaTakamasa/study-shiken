/*
  ================================================================
  /mypage/delete：退会の手続き（M6）
  ================================================================
  docs/spec/05-operations.md 5章。マイページの一番下の「退会の手続きへ」から開きます。
  注意を読み、「上の内容を理解しました」にチェックを入れると、「退会する」ボタンが押せるようになります。

  このファイルは「サーバーコンポーネント」で、ページの題名（metadata）と見出しだけを受け持ちます。
  ログイン状態は人によって違うので、中身はブラウザ側の部品（DeleteAccountScreen）が、
  本人のログイン情報を使って読みます（マイページと同じ理由で "use cache" は使わない）。
*/

import type { Metadata } from "next";

import { DeleteAccountScreen } from "./DeleteAccountScreen";
import { PageHeader } from "@/components/ui/Card";
import { privatePage } from "@/lib/seo";

/*
  ブラウザのタブに「退会の手続き｜スタディしけん｜…」と出る（layout.tsx の template）。
  robots の index: false ＝ 検索サイト（Google など）に「このページは検索結果に出さないで」と伝える設定。
  退会の画面が検索結果に出ても、だれの役にも立たないためです。
*/
// 説明（description）もページごとに書く（2026-11-29 SEO の点検。書かないとトップページの説明が付くため。src/lib/seo.ts の privatePage）
export const metadata: Metadata = privatePage("退会の手続き", "アカウントと学習の記録を削除する手続きの画面です。");

/** 退会の手続きのページ（見出しと、ブラウザ側の部品を並べるだけ） */
export default function DeleteAccountPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader
        title="退会の手続き"
        description="退会すると、アカウントと学習の記録がすべて消えます。下の注意を読んでから、手続きができます。"
      />
      <DeleteAccountScreen />
    </main>
  );
}
