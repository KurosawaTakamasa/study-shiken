"use client";
/*
  ================================================================
  Footer：すべての画面の下に出す帯（法務ページ・著作権表示・注記）
  ================================================================
  ・解説記事の一覧（/articles）へのリンク
  ・擬似言語を動かすページ（/playground）へのリンク
  ・今日の1問の一覧（/q）へのリンク（2026-11-16。配信した問題のページへの入口）
  ・入口のサイト（study-shiken.com。試験を選ぶページ）へのリンク（2026-11-29。ほかの試験のサイトへ移れるように）
  ・法務ページ（利用規約・プライバシーポリシー）
    … 2026-11-29 から、すべてのサイトで共通の文書として入口のサイトにある（docs/spec/07-legal.md）。外のサイトなので <a> で開く
      2026-11-16 に有料プランをやめ、何も売らなくなったので、特定商取引法に基づく表記と料金プランのリンクは外した
  ・© 年 サイト名
  ・「IPA とは関係ありません」という注記
    … 基本情報技術者試験は IPA（独立行政法人情報処理推進機構）が行う試験です。
      このサイトを IPA の公式のサイトだと思われないよう、はっきり書いておきます。

  解答中の画面（/exam/...）では、ヘッダーと同じく出しません（問題に集中できるように）。
  "use client" にしているのは、今の URL（usePathname）を、ブラウザ側で読むためです。
*/

import Link from "next/link";
import { usePathname } from "next/navigation";

import { InstallAppButton } from "@study-shiken/ui/InstallAppButton";

import { PORTAL_ORIGIN, PRIVACY_URL, SITE_NAME, TERMS_URL } from "@/lib/brand";

/*
  著作権表示の年は、サイトを公開した年（2026年）に固定しています。
  © のあとの年は「最初に公開した年」を書くのが一般的です。
  また、new Date() で今の年を出すと、ビルド時に作った HTML（その年のまま）と、
  ブラウザで描いた結果（新しい年）がずれて、表示の食い違い（ハイドレーションのエラー）が起きることがあるためです。
*/
const COPYRIGHT_YEAR = 2026;

/** 運営者のページ（このサイトの中） */
const ABOUT_PAGE = { href: "/about", label: "運営者について" }; // 2026-11-23 の SEO の更新

/** 法務ページ（入口のサイトにある。すべてのサイトで共通の文書） */
const LEGAL_PAGES = [
  { href: TERMS_URL, label: "利用規約" },
  { href: PRIVACY_URL, label: "プライバシーポリシー" },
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
            {/* 解説記事（/articles）。ヘッダーはスマホ幅でいっぱいなので、フッターとトップページから案内する */}
            <li>
              <Link href="/articles" className={SMALL_LINK_CLASS}>
                科目Bの解説記事
              </Link>
            </li>
            {/* X で配信した「今日の1問」の一覧（/q）。問題ページへの入口（検索エンジンにも見つけてもらいやすくする） */}
            <li>
              <Link href="/q" className={SMALL_LINK_CLASS}>
                今日の1問の一覧
              </Link>
            </li>
            {/* 擬似言語をブラウザの中で実行できるページ（/playground）。ヘッダーには置かず、ここから案内する */}
            <li>
              <Link href="/playground" className={SMALL_LINK_CLASS}>
                擬似言語を動かす
              </Link>
            </li>
            <li>
              <Link href={ABOUT_PAGE.href} className={SMALL_LINK_CLASS}>
                {ABOUT_PAGE.label}
              </Link>
            </li>
            {LEGAL_PAGES.map((p) => (
              <li key={p.href}>
                <a href={p.href} className={SMALL_LINK_CLASS}>
                  {p.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {/* 入口のサイトへ（試験を選ぶページ）。ほかの試験の対策サイトも見られるように、案内の中でいちばん目立たせる */}
        <p className="mt-4">
          <a href={PORTAL_ORIGIN} className={`${SMALL_LINK_CLASS} font-bold text-navy`} data-testid="portal-link">
            {SITE_NAME}のトップ（ほかの試験を選ぶ）
          </a>
        </p>
        {/*
          「ホーム画面に追加」のボタン（PWA。2026-11-29 開発者の依頼「スマホの場合のみ」）。
          共通の部品（packages/ui）で、追加できないブラウザや、すでにホーム画面から開いているときは何も出さない。
          sm:hidden ＝ 640px 以上（PC）では出さない（PC の Chrome でもインストールの知らせは来るが、開発者の決めでスマホだけにする）。
          スマホのメニュー（MobileMenu.tsx）の中にもある。ページを読み終えた人にも見つけてもらえるよう、ここにも置く。
        */}
        <InstallAppButton className="mt-4 sm:hidden" />
        <p className="mt-2 text-xs">本サイトは IPA（独立行政法人情報処理推進機構）とは関係ありません。</p>
        <p className="mt-1 text-xs">
          © {COPYRIGHT_YEAR} {SITE_NAME}
        </p>
      </div>
    </footer>
  );
}
