/*
  ================================================================
  /exam/[sessionId]：解答画面
  ================================================================
  解答画面の中身は、すべてブラウザ側の部品（ExamScreen）で作ります。
  M1 では、解答中のセッション（解答・見直しチェック・終了時刻）がブラウザの localStorage にあり、
  サーバーはその中身を知らないためです。

  sessionId は開始ボタンを押したときにブラウザで作るランダムな値なので、ビルドのときには分かりません。
  Cache Components が有効なこのプロジェクトでは、そのような「アクセスされるまで分からない値」を読む部品を
  <Suspense> で囲む必要があります（囲まないとビルドがエラーになる。
  node_modules/next/dist/docs の use-params.md）。
  Suspense ＝ 中身の準備ができるまで、代わりに fallback を表示する React の部品です。
*/

import { Suspense } from "react";

import { privatePage } from "@/lib/seo";

import { ExamScreen } from "./ExamScreen";

// 解答の途中の画面は人ごとに違うので、検索に出さない（src/lib/seo.ts）
// 説明（description）もページごとに書く（2026-11-29 SEO の点検。書かないとトップページの説明が付くため。src/lib/seo.ts の privatePage）
export const metadata = privatePage("解答中", "科目Bの問題を解いている途中の画面です。");

export default function ExamPage() {
  return (
    /*
      data-no-site-header ＝ 「このページにはサイトのヘッダーを出さない」という印（2026-11-29）。
      ヘッダーが届くまでの帯（src/components/HeaderPlaceholder.tsx）を、解答画面では CSS で隠すために付けます（globals.css）。
      contents ＝ この div 自身は箱を作らず、中身が直接 <body> に並んでいるのと同じ見た目にする指定（今までの見た目を変えないため）。
    */
    // data-focus-screen ＝ 問題を解く画面の印（暗い表示と下のタブバーを使わない。2026-12-06。packages/ui/src/mobile.css）
    <div data-no-site-header data-focus-screen className="contents">
      <Suspense fallback={<p className="p-8 text-center text-sub">読み込んでいます…</p>}>
        <ExamScreen />
      </Suspense>
    </div>
  );
}
