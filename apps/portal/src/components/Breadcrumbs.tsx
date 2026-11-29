/*
  ================================================================
  Breadcrumbs：パンくず（今いる場所を、トップからの道のりで示す案内）（入口のサイト。2026-11-29 の SEO の点検で足した）
  ================================================================
  例：「トップ ＞ 利用規約」。画面に出す案内と、検索エンジン向けの構造化データ（BreadcrumbList）を、
  同じ並び（items）から一緒に作ります。2つを別々に書くと、片方だけ直し忘れて食い違うことがあり、
  Google は「画面にない内容を構造化データにだけ書くこと」を認めていないためです。

  基本情報のアプリ（apps/fe/src/components/Breadcrumbs.tsx）と同じ見た目・同じ考え方です。
  構造化データの中身は src/lib/seo.ts の breadcrumbJsonLd が作ります。

  ■ 画面の案内
    <nav aria-label="パンくず"> にして、読み上げソフトに「これはパンくずの案内です」と伝えます。
    今いるページ（最後の項目）はリンクにせず、aria-current="page"（「今ここ」という印）を付けます。
    区切りの「＞」は飾りなので、読み上げない（aria-hidden）ようにします。

  だれが見ても同じ内容なので、サーバーコンポーネント（"use client" なし）です。
*/

import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd, type BreadcrumbItem } from "@/lib/seo";

/** リンクの見た目（本文のリンクと同じ下線つき。キーボードで選んだときは青い枠） */
const LINK_CLASS =
  "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * パンくずの案内と、その構造化データ。
 *
 * @param props.items トップから今いるページまでの並び（最後が今いるページ）
 */
export function Breadcrumbs({ items }: { items: readonly BreadcrumbItem[] }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(items)} />
      <nav aria-label="パンくず" className="mb-4 text-sm text-sub">
        {/*
          スマホ（640px 未満）では1行に収める（max-sm:flex-nowrap）。入りきらない「今いるページ」の名前は「…」で省く
          （同じ名前は、すぐ下の見出し h1 に全部出ているので困らない）。
          min-w-0 ＝ flex の中の項目が、文字の長さより狭く縮めるようにする指定（これがないと truncate が効かない）。
        */}
        <ol className="flex flex-wrap items-center gap-x-2 max-sm:flex-nowrap">
          {items.map((item, i) => {
            const isLast = i === items.length - 1;
            return (
              <li key={item.href} className={`flex items-center gap-x-2 ${isLast ? "max-sm:min-w-0" : "max-sm:shrink-0"}`}>
                {i > 0 && <span aria-hidden="true">＞</span>}
                {isLast ? (
                  <span aria-current="page" className="max-sm:truncate">
                    {item.name}
                  </span>
                ) : (
                  <Link href={item.href} className={LINK_CLASS}>
                    {item.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
