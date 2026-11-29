/*
  ================================================================
  ページが見つからないときの画面（404）
  ================================================================
  not-found.tsx は Next.js の決まった名前のファイルです。次のときに、この画面が出ます。
    ・存在しない URL を開いたとき
    ・画面の処理の中で notFound() を呼んだとき（例：存在しないセットの ID）
  404 ＝「ページが見つからない」ことを表す、HTTP の決まった番号（ステータスコード）です。

  ルートレイアウト（layout.tsx）の中に入るので、ヘッダーとフッターはそのまま出ます。
  行き止まりにならないよう、よく使う画面（トップ・模擬試験・練習）へのリンクを置きます。
*/

import type { Metadata } from "next";

import { LinkButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { privatePage } from "@/lib/seo";

/* ブラウザのタブに「ページが見つかりません｜基本情報技術者試験｜スタディしけん」と出る（layout.tsx の template）。404 の画面には Next.js が noindex を付ける */
export const metadata: Metadata = privatePage("ページが見つかりません", "お探しのページは見つかりませんでした。");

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
              練習
            </LinkButton>
          </li>
        </ul>
      </nav>
    </main>
  );
}
