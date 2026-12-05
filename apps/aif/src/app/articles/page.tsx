/*
  ================================================================
  /articles：解説記事の一覧（AWS AI プラクティショナー。2026-11-29 の SEO の対策 C）
  ================================================================
  記事の題名と説明は src/lib/articles.ts の ARTICLES から読みます（記事のページと食い違わないように）。
  だれが見ても同じ内容なので、サーバーコンポーネントです。

  2026-12-06（開発者の依頼「カードが単調なので絵柄を」）：各記事のカードの右に、小さなサムネイル
  （AWS AI のモチーフと、記事の印の波の模様。packages/ui/src/ExamArt.tsx）を置きました。飾りなので読み上げません。
*/

import Link from "next/link";

import { Thumb } from "@study-shiken/ui/MobileParts";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Card, PageHeader } from "@/components/ui/Card";
import { ARTICLES, formatArticleDate } from "@/lib/articles";
import { pageMetadata } from "@/lib/seo";

// 題名・説明・正規の URL・SNS のカード（src/lib/seo.ts の pageMetadata）
export const metadata = pageMetadata({
  title: "AWS AI プラクティショナー（AIF-C01）解説記事",
  description:
    "AWS 認定 AI プラクティショナー（AIF-C01）の試験の形式・出題範囲・合格点・勉強法と、Amazon Bedrock・RAG・責任ある AI など分野ごとの要点を、AWS の公式資料をもとに解説します。",
  path: "/articles",
});

/** 記事の一覧のページ */
export default function ArticlesPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "解説記事", href: "/articles" }]} />
      {/*
        見出し（h1）に試験の名前を入れる（2026-12-01 の SEO の点検。検索から来た人と検索エンジンに、何の試験のページかを伝えるため）。
        見た目を短く保つため、試験の名前は h1 の中の小さい行にする
      */}
      <PageHeader
        title={
          <>
            <span className="block text-sm font-normal text-sub">AWS 認定 AI プラクティショナー（AIF-C01）</span>
            解説記事
          </>
        }
        description="AWS 認定 AI プラクティショナー（AIF-C01）の試験と勉強のしかたを解説します。" />
      <ul className="space-y-3" data-testid="article-list">
        {ARTICLES.map((a, i) => (
          <li key={a.slug}>
            <Card className="flex items-start gap-4">
              <div className="min-w-0 flex-1">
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
              </div>
              <Thumb mark={String(i + 1).padStart(2, "0")} art="aif" kind="article" seed={i} small className="size-16 shrink-0 !p-2 sm:size-20" />
            </Card>
          </li>
        ))}
      </ul>
    </main>
  );
}
