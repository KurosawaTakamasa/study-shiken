/*
  ================================================================
  トップページ（/）
  ================================================================
  今は仮のページです。M1 ではセット一覧への入口だけを置き、M5 で本番のトップページを作ります。
  開発中だけ、問題のプレビュー画面へのリンクを表示します。
*/

import Link from "next/link";

export default function Home() {
  // 本番かどうか（/preview は本番では 404 なので、リンクも出さない）
  const isDev = process.env.NODE_ENV !== "production";

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-16">
      <h1 className="mb-2 text-2xl font-bold text-navy">科目B演習（仮称）</h1>
      <p className="mb-6 text-sub">基本情報技術者試験 科目B の演習アプリです。本番の CBT に近い画面で問題を解けます。</p>
      <p className="mb-8">
        <Link href="/mock" className="inline-block rounded bg-navy px-6 py-3 font-bold text-white hover:bg-navy2">
          セットを選んで始める
        </Link>
      </p>
      {isDev && (
        // Link ＝ Next.js のリンク部品。画面全体を読み込み直さずに移動できる
        <Link href="/preview" className="text-navy underline">
          問題プレビュー（開発用）
        </Link>
      )}
    </main>
  );
}
