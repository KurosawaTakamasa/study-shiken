/*
  ================================================================
  /admin/reports：誤り報告の管理画面（M10。admin グループの人だけ）
  ================================================================
  docs/spec/03-features.md 5章。報告の一覧と絞り込み、状態（未対応・対応中・対応済み）の変更、
  問題ごとの平均評価と件数を表示します。

  このファイルはサーバーコンポーネントで、題名と見出しだけを受け持ちます。
  中身は管理者のログイン情報で読むので、ブラウザ側の部品（AdminReportsScreen）が読みます
  （"use cache" を使わない理由は src/app/mypage/page.tsx と同じ）。

  ■ 守っているのは画面ではなく API
    管理者でない人がこの URL を開いても、報告や評価の API（listReports など）が管理者（role が admin）以外を断るので、
    中身は読めません。画面は「管理者だけが使えます」と案内するだけです。

  ■ 検索結果に出さない
    robots の index: false ＝ 検索エンジンに「このページを検索結果に載せないで」と伝える設定。
    管理画面は一般の人に見せるものではないためです。
*/

import type { Metadata } from "next";

import { AdminReportsScreen } from "./AdminReportsScreen";
import { PageHeader } from "@/components/ui/Card";
import { privatePage } from "@/lib/seo";

// 説明（description）もページごとに書く（2026-11-29 SEO の点検。書かないとトップページの説明が付くため。src/lib/seo.ts の privatePage）
export const metadata: Metadata = privatePage("誤り報告の管理", "問題の誤り報告を確かめ、状態を変えるための管理者用の画面です。");

/** 誤り報告の管理画面（見出しと、ブラウザ側の部品を並べるだけ） */
export default function AdminReportsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <PageHeader title="誤り報告の管理" description="報告の確認と状態の変更、問題ごとの評価の確認ができます。" />
      <AdminReportsScreen />
    </main>
  );
}
