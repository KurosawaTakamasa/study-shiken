/*
  ================================================================
  Breadcrumbs：パンくず（今いる場所を、トップからの道のりで示す案内）と、その構造化データ（AWS-9）
  ================================================================
  例：「トップ ＞ 解説記事 ＞ AIB-C01 とは？」。AWS AI のアプリ（apps/aif/src/components/Breadcrumbs.tsx）と同じ部品です。
  画面に出す案内と、検索エンジン向けの構造化データ（BreadcrumbList）を、同じ並び（items）から一緒に作ります。
  2つを別々に書くと、片方だけ直し忘れて食い違うことがあるためです。

  共通の部品（packages/cert-ui/src/components/Breadcrumbs.tsx）は、公開の前に作ったので構造化データを出しません。
  CLF・SAA のサイトと共有の部品は変えない決まりなので、構造化データつきの部品を、このアプリの中に置いています。

  ■ BreadcrumbList（構造化データ）
    schema.org の「パンくずの並び」の型です。Google は、検索結果で URL の代わりに
    この道のり（例：sc.study-shiken.com › 解説記事 › …）を出すことがあります。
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
 * パンくずの構造化データ（BreadcrumbList）だけを作る。
 *
 * 画面のパンくずは共通の部品（packages/cert-ui）が出しているページ（模擬試験の一覧・練習の一覧・回のページ）で、
 * 構造化データだけを足すために使います（2026-12-06 の SEO の確かめで足した。共通の部品は別の担当も使うので変えない）。
 * そのページでは、共通の部品のパンくずと同じ並びを渡すこと（画面と構造化データが食い違わないように）。
 *
 * @param items トップから今いるページまでの並び（最後が今いるページ）
 * @returns JSON-LD の中身
 */
export function breadcrumbJsonLd(items: readonly BreadcrumbItem[]) {
  return {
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
}

/**
 * パンくずの案内と、その構造化データ。
 *
 * @param props.items トップから今いるページまでの並び（最後が今いるページ）
 */
export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const jsonLd = breadcrumbJsonLd(items);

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
