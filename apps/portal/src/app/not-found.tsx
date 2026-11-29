/*
  ================================================================
  ページが見つからないときの画面（404）（入口のサイト。2026-11-29 の SEO の点検で足した）
  ================================================================
  not-found.tsx は Next.js の決まった名前のファイルです。存在しない URL を開いたときに、この画面が出ます。
  404 ＝「ページが見つからない」ことを表す、HTTP の決まった番号（ステータスコード）です。

  それまでは Next.js の既定の画面（英語の「404: This page could not be found.」）が出ていて、
  ブラウザのタブの題名も英語になり、行き止まりのページになっていました。
  基本情報のアプリ（apps/fe/src/app/not-found.tsx）と同じく、日本語の案内と、よく使うページへのリンクを置きます。

  検索には出しません（Next.js が 404 のページに自動で noindex を付けます）。
  ルートレイアウト（layout.tsx）の中に入るので、ヘッダーとフッターはそのまま出ます。
*/

import type { Metadata } from "next";

import { LinkButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";

/* ブラウザのタブに「ページが見つかりません｜スタディしけん」と出る（layout.tsx の title.template） */
export const metadata: Metadata = {
  title: "ページが見つかりません",
};

/** 404 の画面（受け取る値はない） */
export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageHeader
        title="ページが見つかりません"
        description="URL がまちがっているか、ページが移動・削除された可能性があります。下のリンクから、ほかのページに移れます。"
      />
      <nav aria-label="おもなページ">
        <ul className="flex flex-wrap gap-3">
          <li>
            {/* いちばん大事な行き先（トップ）だけを primary にする（1画面に1つが目安） */}
            <LinkButton href="/">トップページへ</LinkButton>
          </li>
          <li>
            <LinkButton href="/about" variant="secondary">
              運営者について
            </LinkButton>
          </li>
        </ul>
      </nav>
    </main>
  );
}
