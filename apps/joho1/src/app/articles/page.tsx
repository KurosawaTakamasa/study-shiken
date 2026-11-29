/*
  ================================================================
  /articles：解説記事の一覧（共通テスト「情報Ⅰ」。docs/spec/12-joho1.md 11章）
  ================================================================
  記事の題名と説明は src/lib/articles.ts の ARTICLES から読みます（記事のページと食い違わないように）。
  だれが見ても同じ内容なので、サーバーコンポーネント（"use client" なし。サーバーで HTML を作る部品）です。
*/

import Link from "next/link";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Card, PageHeader } from "@/components/ui/Card";
import { ARTICLES, formatArticleDate } from "@/lib/articles";
import { pageMetadata } from "@/lib/seo";

// 題名・説明・正規の URL・SNS のカード（og:url も入れるため pageMetadata で作る。src/lib/seo.ts）
export const metadata = pageMetadata({
  title: "情報Ⅰの解説記事（試験・頻出テーマ・勉強法）",
  description:
    "共通テスト「情報Ⅰ」の試験の形と配点、プログラム表記の読み方、データの活用・情報デザイン・ネットワークの頻出テーマ、勉強法を解説します。",
  path: "/articles",
  withImage: true,
});

/** 記事の一覧のページ */
export default function ArticlesPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "解説記事", href: "/articles" }]} />
      <PageHeader title="解説記事" description="共通テスト「情報Ⅰ」の試験のしくみと、よく出るテーマ、勉強のしかたを解説します。" />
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
