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

import { usePathname } from "next/navigation";

import { InstallAppButton } from "@study-shiken/ui/InstallAppButton";
import { SiteFooter, type FooterLink } from "@study-shiken/ui/SiteFooter";

import { APP_NAME, PORTAL_ORIGIN, PRIVACY_URL, SITE_NAME, TERMS_URL } from "@/lib/brand";

/*
  2026-12-05：形（ロゴ・リンクの並び・注記・著作権の表示）は、すべてのサイトで共通の部品 SiteFooter（packages/ui/src/SiteFooter.tsx）にした。
  ここでは、このサイトのリンクと注記だけを決める。著作権の表示の年（2026年に固定）も SiteFooter の中にある。
*/

/** フッターのリンク（上から順に、このサイトの中のページ → 入口のサイトにある共通の文書） */
const LINKS: FooterLink[] = [
  // 解説記事（/articles）。ヘッダーはスマホ幅でいっぱいなので、フッターとトップページから案内する
  { href: "/articles", label: "科目Bの解説記事" },
  // X で配信した「今日の1問」の一覧（/q）。問題ページへの入口（検索エンジンにも見つけてもらいやすくする）
  { href: "/q", label: "今日の1問の一覧" },
  // 擬似言語をブラウザの中で実行できるページ（/playground）
  { href: "/playground", label: "擬似言語を動かす" },
  // 運営者のページ（このサイトの中。2026-11-23 の SEO の更新）
  { href: "/about", label: "運営者について" },
  // 法務ページ（入口のサイトにある。すべてのサイトで共通の文書）
  { href: TERMS_URL, label: "利用規約", external: true },
  { href: PRIVACY_URL, label: "プライバシーポリシー", external: true },
];

/** フッター（受け取る値はない） */
export function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/exam/")) return null;
  return (
    <SiteFooter
      siteName={SITE_NAME}
      examName={APP_NAME}
      portalHref={PORTAL_ORIGIN}
      examId="fe"
      links={LINKS}
      disclaimer="本サイトは IPA（独立行政法人情報処理推進機構）とは関係ありません。"
      extra={
        /*
          「ホーム画面に追加」のボタン（PWA。2026-11-29 開発者の依頼「スマホの場合のみ」）。
          共通の部品（packages/ui）で、追加できないブラウザや、すでにホーム画面から開いているときは何も出さない。
          sm:hidden ＝ 640px 以上（PC）では出さない。スマホのメニュー（MobileMenu.tsx）の中にもある。
        */
        <InstallAppButton className="mt-3 sm:hidden" />
      }
    />
  );
}
