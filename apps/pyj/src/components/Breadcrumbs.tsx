/*
  ================================================================
  Breadcrumbs：パンくず（今いる場所を、トップからの道のりで示す案内）と、その構造化データ（Python 3 実践試験。2026-12-15 の PY-5）
  ================================================================
  例：「トップ ＞ 解説記事 ＞ Python 3 エンジニア認定実践試験とは？」。G検定のアプリ（apps/gk/src/components/Breadcrumbs.tsx）と同じ部品です。
  画面に出す案内と、検索エンジン向けの構造化データ（BreadcrumbList）を、同じ並び（items）から一緒に作ります。
  2つを別々に書くと、片方だけ直し忘れて食い違うことがあるためです。

  共通の部品（packages/cert-ui/src/components/Breadcrumbs.tsx）は、公開の前に作ったので構造化データを出しません。
  ほかのサイトと共有の部品は変えない決まりなので、構造化データつきの部品を、このアプリの中に置いています。
  構造化データは、公開の前（src/lib/site.ts の indexable が false）は出ません（部品 JsonLd が止める）。

  ■ BreadcrumbList（構造化データ）
    schema.org の「パンくずの並び」の型です。Google は、検索結果で URL の代わりに
    この道のり（例：python-jissen.study-shiken.com › 解説記事 › …）を出すことがあります。
    ここでは分かりやすさのため、すべての項目に URL を入れます。

  ■ 画面の案内
    <nav aria-label="パンくず"> にして、読み上げソフトに「これはパンくずの案内です」と伝えます。
    今いるページ（最後の項目）はリンクにせず、aria-current="page"（「今ここ」という印）を付けます。
    区切りの「＞」は飾りなので、読み上げない（aria-hidden）ようにします。

  だれが見ても同じ内容なので、サーバーコンポーネント（"use client" なし）です。
*/

import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/lib/site";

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
      // いちばん上は最後に / を付けない（住所の頭の下では /<住所>/ が /<住所> へ転送されるため）
      item: `${SITE.siteOrigin}${item.href === "/" ? "" : item.href}`,
    })),
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <nav aria-label="パンくず" className="mb-4 text-sm text-sub">
        <ol className="flex flex-wrap items-center gap-x-2">
          {items.map((item, i) => {
            const isLast = i === items.length - 1;
            return (
              /*
                スマホ（640px 未満）では、最後の項目（今いるページ）を出さない。
                すぐ下の見出し（h1）と同じ文字で、長い記事の題名だと「＞」だけが前の行に残る不自然な折り返しになるため
              */
              <li key={item.href} className={`flex items-center gap-x-2 ${isLast ? "max-sm:hidden" : ""}`}>
                {i > 0 && <span aria-hidden="true">＞</span>}
                {isLast ? (
                  <span aria-current="page">{item.name}</span>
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
