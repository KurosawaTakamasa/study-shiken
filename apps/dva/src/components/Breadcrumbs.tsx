/*
  ================================================================
  Breadcrumbs：パンくず（今いる場所を、トップからの道のりで示す案内）
  ================================================================
  例：「トップ ＞ 模擬試験 ＞ 模擬試験 第1回」。AWS AI のアプリ（apps/aif/src/components/Breadcrumbs.tsx）の写しです（2026-12-03 の AWS-9）。
  共有の部品（packages/cert-ui の Breadcrumbs）は構造化データを出さない（公開の前の決まり）ので、公開した SAA・DVA ではこちらを使います（DVA は SAA の写し。2026-12-21）。
  画面に出す案内と、検索エンジン向けの構造化データ（BreadcrumbList）を、
  同じ並び（items）から一緒に作ります。2つを別々に書くと、片方だけ直し忘れて食い違うことがあるためです。

  ■ BreadcrumbList（構造化データ）
    schema.org の「パンくずの並び」の型です。Google は、パソコンの検索結果で URL の代わりに
    この道のり（例：study-shiken.com › dva › 模擬試験 › 第1回）を出すことがあります（2026-11-16 の SEO の更新）。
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
                スマホ（640px 未満）では、最後の項目（今いるページ）を出さない（2026-11-29）。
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
