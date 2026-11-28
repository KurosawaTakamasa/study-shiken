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

import { ExamScreen } from "./ExamScreen";
import { NOINDEX } from "@/lib/seo";

// 解答の途中の画面は人ごとに違うので、検索に出さない（src/lib/seo.ts）
export const metadata = { title: "解答中", robots: NOINDEX };

export default function ExamPage() {
  return (
    <Suspense fallback={<p className="p-8 text-center text-sub">読み込んでいます…</p>}>
      <ExamScreen />
    </Suspense>
  );
}
