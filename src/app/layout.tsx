/*
  ================================================================
  すべての画面に共通する「外枠」（ルートレイアウト）
  ================================================================
  <html> と <body> はここで1回だけ書き、各画面（page.tsx）は {children} の位置に入ります。
  上から順に「ヘッダー → 各画面の本文（<main>）→ フッター」と並べます。

  日本語のサイトなので lang="ja" にしています。
  lang は、ブラウザの読み上げ機能や、日本語用の文字の選び方・改行の位置に使われます。

  文字の種類（フォント）は、利用者のパソコン・スマホに入っている日本語のフォントを使います
  （globals.css の font-family）。Web フォントを読み込まないので、表示が速く、
  ビルド時にフォントをダウンロードする必要もありません。
*/

import type { Metadata } from "next";

import { Suspense } from "react";

import { AmplifyClient } from "@/components/AmplifyClient";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { FULL_NAME, TAGLINE } from "@/lib/brand";

import "./globals.css";

/*
  metadata ＝ ページの題名（ブラウザのタブや検索結果に出る）や説明。
  title.default は、画面が自分で題名を決めていないとき（トップページなど）に使う題名です。
  title.template の %s には、各画面で決めた題名が入ります
  （例：「料金プラン｜スタディしけん｜基本情報技術者試験科目B模試」）。
  名前は src/lib/brand.ts から読みます（名前を変えるときに、1か所を直せば済むように）。
*/
export const metadata: Metadata = {
  title: {
    default: FULL_NAME,
    template: `%s｜${FULL_NAME}`,
  },
  description: TAGLINE,
};

/**
 * ルートレイアウト。
 * LayoutProps<"/"> は Next.js 16 が自動で用意する型で、children（中に入る画面）を含みます。
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full">
      {/*
        body を「縦に並べる flex」（flex flex-col）にし、高さを画面いっぱい以上（min-h-full）にしています。
        フッターの側に mt-auto（上の余白を、余っている分だけ取る）を付けているので、
        本文が短い画面（404 など）でも、フッターが画面の一番下に来ます。
      */}
      <body className="flex min-h-full flex-col">
        {/*
          AmplifyClient で全体を包むと、どの画面からもログイン状態を読めるようになります。
          Header と Footer は今の URL（usePathname）を読む（解答画面では出さないため）ので、
          Cache Components の決まりに従って <Suspense> で囲んでいます（URL は、アクセスされるまで分からない値のため）。
        */}
        <AmplifyClient>
          <Suspense fallback={null}>
            <Header />
          </Suspense>
          {children}
          <Suspense fallback={null}>
            <Footer />
          </Suspense>
        </AmplifyClient>
      </body>
    </html>
  );
}
