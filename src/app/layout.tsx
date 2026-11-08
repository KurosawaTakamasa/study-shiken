/*
  ================================================================
  すべての画面に共通する「外枠」（ルートレイアウト）
  ================================================================
  <html> と <body> はここで1回だけ書き、各画面（page.tsx）は {children} の位置に入ります。

  日本語のサイトなので lang="ja" にしています。
  lang は、ブラウザの読み上げ機能や、日本語用の文字の選び方・改行の位置に使われます。

  文字の種類（フォント）は、利用者のパソコン・スマホに入っている日本語のフォントを使います
  （globals.css の font-family）。Web フォントを読み込まないので、表示が速く、
  ビルド時にフォントをダウンロードする必要もありません。
*/

import type { Metadata } from "next";

import { Suspense } from "react";

import { AmplifyClient } from "@/components/AmplifyClient";
import { Header } from "@/components/Header";

import "./globals.css";

/*
  metadata ＝ ページの題名（ブラウザのタブに出る）や説明。
  title.template の %s には、各画面で決めた題名が入ります（例：「問題プレビュー｜科目B演習」）。
  アプリ名は未定のため、仮称にしています（docs/spec/00-overview.md の要確認事項 Q1）。
*/
export const metadata: Metadata = {
  title: {
    default: "科目B演習（仮称）",
    template: "%s｜科目B演習（仮称）",
  },
  description: "基本情報技術者試験 科目B の演習アプリ。本番の CBT に近い画面で問題を解けます。",
};

/**
 * ルートレイアウト。
 * LayoutProps<"/"> は Next.js 16 が自動で用意する型で、children（中に入る画面）を含みます。
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full">
      <body className="flex min-h-full flex-col">
        {/*
          AmplifyClient で全体を包むと、どの画面からもログイン状態を読めるようになります。
          Header は今の URL（usePathname）を読むので、Cache Components の決まりに従って
          <Suspense> で囲んでいます（URL は、アクセスされるまで分からない値のため）。
        */}
        <AmplifyClient>
          <Suspense fallback={null}>
            <Header />
          </Suspense>
          {children}
        </AmplifyClient>
      </body>
    </html>
  );
}
