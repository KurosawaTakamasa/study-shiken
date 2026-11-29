/*
  ================================================================
  ページが見つからないときの画面（404）── 共通テスト「情報Ⅰ」（2026-11-29 の SEO の点検で足した）
  ================================================================
  not-found.tsx は Next.js の決まった名前のファイルです。次のときに、この画面が出ます。
    ・存在しない URL を開いたとき
    ・画面の処理の中で notFound() を呼んだとき（例：存在しない回・用語・論点の ID。src/app/sets/[setId]/page.tsx など）
  404 ＝「ページが見つからない」ことを表す、HTTP の決まった番号（ステータスコード）です。

  これまでは Next.js が用意した英語の画面（This page could not be found.）が出ていました。
  リンク切れなどで来た人が行き止まりにならないよう、日本語の説明と、よく使う画面へのリンクを置きます。
  検索に載せない印（noindex）は、404 のときに Next.js が自動で付けます。
  形は AWS AI のアプリ（apps/aif/src/app/not-found.tsx）とそろえています。
*/

import type { Metadata } from "next";

import { LinkButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";

/* ブラウザのタブに「ページが見つかりません｜共通テスト 情報Ⅰ 模試｜スタディしけん」と出る（layout.tsx の template） */
export const metadata: Metadata = {
  title: "ページが見つかりません",
};

/** 404 の画面（受け取る値はない） */
export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageHeader
        title="ページが見つかりません"
        description="URL がまちがっているか、ページが移動・削除された可能性があります。下のリンクから、ほかの画面に移れます。"
      />
      <nav aria-label="おもな画面">
        <ul className="flex flex-wrap gap-3">
          <li>
            {/* いちばん大事な行き先（トップ）だけを primary にする（1画面に1つが目安） */}
            <LinkButton href="/">トップページへ</LinkButton>
          </li>
          <li>
            <LinkButton href="/mock" variant="secondary">
              模擬試験
            </LinkButton>
          </li>
          <li>
            <LinkButton href="/practice" variant="secondary">
              論点の練習
            </LinkButton>
          </li>
          <li>
            <LinkButton href="/words" variant="secondary">
              用語集
            </LinkButton>
          </li>
          <li>
            <LinkButton href="/articles" variant="secondary">
              解説記事
            </LinkButton>
          </li>
        </ul>
      </nav>
    </main>
  );
}
