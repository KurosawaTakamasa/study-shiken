/*
  ================================================================
  /articles：解説記事の一覧（情報処理安全確保支援士試験。AWS 認定のサイトと同じ形）
  ================================================================
  記事の題名と説明は src/lib/articles.ts の ARTICLES から読みます（記事のページと食い違わないように）。
  だれが見ても同じ内容なので、サーバーコンポーネントです（AWS AI の /articles と同じ形）。
  記事が0本のときは「準備中」の文を出します（2026-12-05 に3本を足したので、今は一覧が出る）。
*/

import { Card, PageHeader } from "@study-shiken/ui/Card";
import Link from "next/link";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ARTICLES, formatArticleDate } from "@/lib/articles";
import { sitePageMetadata } from "@/lib/seo";

// 題名・説明・正規の URL・SNS のカード（src/lib/seo.ts の sitePageMetadata）
export const metadata = sitePageMetadata({
  // 2026-12-06：新制度の科目B と、分野ごとの頻出論点の記事を足したので、題名と説明を広げた
  title: "情報処理安全確保支援士 科目A-2・新制度の解説記事",
  description:
    "情報処理安全確保支援士試験の科目A-2（午前Ⅱ）の分野ごとの頻出論点・勉強の計画と、2027年度からの新しい制度・選択式の科目B を、IPA の公式の資料をもとに解説します。",
  path: "/articles",
});

/** 記事の一覧のページ */
export default function ArticlesPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "解説記事", href: "/articles" }]} />
      {/*
        見出し（h1）に試験の名前を入れる（検索から来た人と検索エンジンに、何の試験のページかを伝えるため）。
        見た目を短く保つため、試験の名前は h1 の中の小さい行にする（AWS AI と同じ）
      */}
      <PageHeader
        title={
          <>
            <span className="block text-sm font-normal text-sub">情報処理安全確保支援士試験 科目A-2</span>
            解説記事
          </>
        }
        description="情報処理安全確保支援士試験の科目A-2（午前Ⅱ）の頻出論点と勉強のしかた、2027年度からの新しい制度を解説します。"
      />
      {/*
        用語集への案内（2026-12-06）。記事を読んでいて分からない用語があったときに、すぐ調べられるようにする。
        検索エンジンも、ページの中のリンクをたどって用語集を見つける
      */}
      <p className="mb-4 rounded-md border border-line bg-paper p-3 text-sm" data-testid="article-list-glossary">
        用語の意味を調べるなら：
        <Link
          href="/glossary"
          className="font-bold text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
        >
          情報処理安全確保支援士の用語集
        </Link>
        （暗号・認証・ネットワークなど、図と表で解説）
      </p>
      {ARTICLES.length === 0 && (
        <Card>
          <p data-testid="article-list-empty">解説記事は準備中です。公開したら、このページに並びます。</p>
        </Card>
      )}
      <ul className="space-y-3" data-testid="article-list">
        {ARTICLES.map((a) => (
          <li key={a.slug}>
            <Card>
              <h2 className="text-lg font-bold">
                <Link
                  href={`/articles/${a.slug}`}
                  className="text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
                >
                  {a.title}
                </Link>
              </h2>
              <p className="mt-1 text-sm">{a.description}</p>
              <p className="mt-1 text-xs text-sub">
                更新日：<time dateTime={a.updated}>{formatArticleDate(a.updated)}</time>
              </p>
            </Card>
          </li>
        ))}
      </ul>
    </main>
  );
}
