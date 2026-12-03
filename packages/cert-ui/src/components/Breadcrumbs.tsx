/*
  ================================================================
  Breadcrumbs：パンくず（今いる場所を、トップからの道のりで示す案内）
  ================================================================
  例：「トップ ＞ 模擬試験 ＞ 模擬試験 第1回」。AWS AI のアプリ（apps/aif/src/components/Breadcrumbs.tsx）の写しです（AWS-8）。

  ■ AWS AI との違い：構造化データ（BreadcrumbList）は、まだ出さない
    AWS AI の部品は、検索エンジン向けの構造化データ（JSON-LD）も一緒に出します。JSON-LD は <script> の中身に JSON を
    そのまま書く必要があり、React では dangerouslySetInnerHTML（文字をそのまま HTML に入れる書き方）でしか書けません。
    CLF・SAA のサイトは、公開の前で検索に載せない（noindex）ので、構造化データは役に立たず、
    dangerouslySetInnerHTML を使わない決まり（この作業での開発者の指示）を優先して、画面の案内だけにしました。
    公開の準備（docs/spec/13-aws-clf-saa.md の AWS-9）で、構造化データを出すかを決め直します。

  ■ 画面の案内
    <nav aria-label="パンくず"> にして、読み上げソフトに「これはパンくずの案内です」と伝えます。
    今いるページ（最後の項目）はリンクにせず、aria-current="page"（「今ここ」という印）を付けます。
    区切りの「＞」は飾りなので、読み上げない（aria-hidden）ようにします。

  だれが見ても同じ内容なので、サーバーコンポーネント（"use client" なし）です。
*/

import Link from "next/link";

/** パンくずの1項目。href はサイトの中のパス（"/" から始まる） */
export type BreadcrumbItem = { name: string; href: string };

/** リンクの見た目（記事ページと同じ） */
const LINK_CLASS =
  "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * パンくずの案内。
 *
 * @param props.items トップから今いるページまでの並び（最後が今いるページ）
 */
export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <>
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
