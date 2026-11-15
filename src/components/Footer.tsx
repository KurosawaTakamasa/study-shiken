"use client";
/*
  ================================================================
  Footer：すべての画面の下に出す帯（料金プラン・法務ページ・著作権表示・注記）
  ================================================================
  ・料金プラン（/pricing）へのリンク
  ・解説記事の一覧（/articles）へのリンク
  ・擬似言語を動かすページ（/playground）へのリンク
  ・法務ページ（特定商取引法に基づく表記・利用規約・プライバシーポリシー）
    … 内容は src/app/legal/ の3つのページ（docs/spec/07-legal.md）
  ・© 年 サイト名
  ・「IPA とは関係ありません」という注記
    … 基本情報技術者試験は IPA（独立行政法人情報処理推進機構）が行う試験です。
      このサイトを IPA の公式のサイトだと思われないよう、はっきり書いておきます。

  解答中の画面（/exam/...）では、ヘッダーと同じく出しません（問題に集中できるように）。
  "use client" にしているのは、今の URL（usePathname）を、ブラウザ側で読むためです。
*/

import Link from "next/link";
import { usePathname } from "next/navigation";

import { SITE_NAME } from "@/lib/brand";

/*
  著作権表示の年は、サイトを公開した年（2026年）に固定しています。
  © のあとの年は「最初に公開した年」を書くのが一般的です。
  また、new Date() で今の年を出すと、ビルド時に作った HTML（その年のまま）と、
  ブラウザで描いた結果（新しい年）がずれて、表示の食い違い（ハイドレーションのエラー）が起きることがあるためです。
*/
const COPYRIGHT_YEAR = 2026;

/** 法務ページ */
const LEGAL_PAGES = [
  { href: "/legal/tokushoho", label: "特定商取引法に基づく表記" },
  { href: "/legal/terms", label: "利用規約" },
  { href: "/legal/privacy", label: "プライバシーポリシー" },
];

/** フッターの小さなリンクのクラス（押せる高さ 44px を取る。docs/design/guidelines.md） */
const SMALL_LINK_CLASS =
  "inline-flex min-h-11 items-center underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/** フッター（受け取る値はない） */
export function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/exam/")) return null;

  return (
    // mt-auto ＝ 上の余白を、余っている分だけ取る。本文が短い画面でも、フッターが一番下に来る（layout.tsx を参照）
    <footer className="mt-auto border-t border-line bg-paper text-sm text-sub">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <nav aria-label="サイトの案内">
          {/* flex-wrap ＝ 横に入りきらないときは折り返す（スマホ幅で、はみ出さないように） */}
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <li>
              <Link
                href="/pricing"
                className="inline-flex min-h-11 items-center font-bold text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
              >
                料金プラン
              </Link>
            </li>
            {/* 解説記事（/articles）。ヘッダーはスマホ幅でいっぱいなので、フッターとトップページから案内する */}
            <li>
              <Link href="/articles" className={SMALL_LINK_CLASS}>
                科目Bの解説記事
              </Link>
            </li>
            {/* 擬似言語をブラウザの中で実行できるページ（/playground）。ヘッダーには置かず、ここから案内する */}
            <li>
              <Link href="/playground" className={SMALL_LINK_CLASS}>
                擬似言語を動かす
              </Link>
            </li>
            {LEGAL_PAGES.map((p) => (
              <li key={p.href}>
                <Link href={p.href} className={SMALL_LINK_CLASS}>
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="mt-4 text-xs">本サイトは IPA（独立行政法人情報処理推進機構）とは関係ありません。</p>
        <p className="mt-1 text-xs">
          © {COPYRIGHT_YEAR} {SITE_NAME}
        </p>
      </div>
    </footer>
  );
}
