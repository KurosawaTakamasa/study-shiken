/*
  ================================================================
  Breadcrumbs：パンくず（今いる場所を、トップからの道のりで示す案内）
  ================================================================
  例：「トップ ＞ 今日の1問 ＞ No.5」。画面に出す案内と、検索エンジン向けの構造化データ（BreadcrumbList）を、
  同じ並び（items）から一緒に作ります。2つを別々に書くと、片方だけ直し忘れて食い違うことがあるためです。

  ■ BreadcrumbList（構造化データ）
    schema.org の「パンくずの並び」の型です。Google は、パソコンの検索結果で URL の代わりに
    この道のり（例：fe.study-shiken.com › 今日の1問 › No.5）を出すことがあります（2026-11-16 の SEO の更新）。
    Google の決まりで、最後の項目（今いるページ）の URL は省いてもよいことになっていますが、
    ここでは分かりやすさのため、すべての項目に URL を入れます。

  ■ 画面の案内
    <nav aria-label="パンくず"> にして、読み上げソフトに「これはパンくずの案内です」と伝えます。
    今いるページ（最後の項目）はリンクにせず、aria-current="page"（「今ここ」という印）を付けます。
    区切りの「＞」は飾りなので、読み上げない（aria-hidden）ようにします。

  だれが見ても同じ内容なので、サーバーコンポーネント（"use client" なし）です。
*/

import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { SITE_ORIGIN } from "@/lib/brand";

/** パンくずの1項目。href はサイトの中のパス（"/" から始まる） */
export type BreadcrumbItem = { name: string; href: string };

/** リンクの見た目（記事ページと同じ） */
const LINK_CLASS =
  "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * パンくずの案内と、その構造化データ。
 *
 * @param props.items トップから今いるページまでの並び（最後が今いるページ）
 */
export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1, // 1 から数える（schema.org の決まり）
      name: item.name,
      // いちばん上は最後に / を付けない（住所の頭の下では /fe/ が /fe へ転送されるため。2026-12-21）
      item: `${SITE_ORIGIN}${item.href === "/" ? "" : item.href}`,
    })),
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <nav aria-label="パンくず" className="mb-4 text-sm text-sub">
        {/*
          スマホ（640px 未満）では、パンくずを1行に収める（max-sm:flex-nowrap）。
          記事の題名のような長い「今いるページ」の名前は、折り返すと「＞」だけが前の行に残ったりして読みにくいので、
          入りきらない分を「…」で省く（max-sm:truncate）。同じ名前は、すぐ下の見出し（h1）に全部出ているので困らない。
          min-w-0 ＝ flex の中の項目が、文字の長さより狭く縮めるようにする指定（これがないと truncate が効かない）。
          PC では今までどおり、折り返して全部を出す。
        */}
        <ol className="flex flex-wrap items-center gap-x-2 max-sm:flex-nowrap">
          {items.map((item, i) => {
            const isLast = i === items.length - 1;
            return (
              <li
                key={item.href}
                className={`flex items-center gap-x-2 ${isLast ? "max-sm:min-w-0" : "max-sm:shrink-0"}`}
              >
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
