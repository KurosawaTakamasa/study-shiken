/*
  ================================================================
  /articles：解説記事の一覧（高校生物 演習。2026-11-29 開発者の依頼「SEO対策も万全に」）
  ================================================================
  記事の題名と説明は src/lib/articles.ts の ARTICLES から読みます（記事のページと食い違わないように）。
  だれが見ても同じ内容なので、サーバーコンポーネントです。
*/

import Link from "next/link";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Card, PageHeader } from "@/components/ui/Card";
import { ARTICLES, formatArticleDate } from "@/lib/articles";
import { pageMetadata } from "@/lib/seo";

// 題名・説明・正規の URL・SNS のカード（og:url など）をまとめて作る（src/lib/seo.ts の pageMetadata）
export const metadata = pageMetadata({
  title: "生物基礎の解説記事（共通テスト・勉強法）",
  description: "共通テスト「生物基礎」の試験の形・第1章の要点・グラフと実験の読み取り・用語の覚え方・勉強の進め方を、大学入試センターの公式資料と授業資料をもとに解説します。",
  path: "/articles",
});

/** 記事の一覧のページ */
export default function ArticlesPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "解説記事", href: "/articles" }]} />
      <PageHeader title="解説記事" description="共通テスト「生物基礎」の試験と、勉強のしかたを解説します。" />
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
