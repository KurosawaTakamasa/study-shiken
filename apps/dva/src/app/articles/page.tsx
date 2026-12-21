/*
  ================================================================
  /articles：解説記事の一覧（AWS 認定 デベロッパー アソシエイト。2026-12-21 の DVA-5）
  ================================================================
  記事の題名と説明は src/lib/articles.ts の ARTICLES から読みます（記事のページと食い違わないように）。
  だれが見ても同じ内容なので、サーバーコンポーネントです。SAA の記事の一覧（apps/saa/src/app/articles/page.tsx）と同じ形です。
  記事を書くまでは「準備中」のページで、検索に載せていませんでした。記事を書いたので、ふつうの一覧にして検索に載せます。
*/

import { pageMetadata } from "@study-shiken/cert-ui/seo";
import { Card, PageHeader } from "@study-shiken/ui/Card";
import Link from "next/link";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ARTICLES, formatArticleDate } from "@/lib/articles";
import { SITE } from "@/lib/site";

// 題名・説明・正規の URL・SNS のカード（共有の部品の pageMetadata）
export const metadata = pageMetadata(SITE, {
  title: "AWS DVA（DVA-C03）解説記事",
  description:
    "AWS 認定 デベロッパー アソシエイト（DVA-C03）の試験の形式・4つの分野・DVA-C02 との違い・勉強の進め方と、Lambda・DynamoDB・デプロイの方式の要点を、AWS の公式資料をもとに解説します。",
  path: "/articles",
});

/** 記事の一覧のページ */
export default function ArticlesPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "解説記事", href: "/articles" }]} />
      {/*
        見出し（h1）に試験の名前を入れる（検索から来た人と検索エンジンに、何の試験のページかを伝えるため。SAA と同じ）。
        見た目を短く保つため、試験の名前は h1 の中の小さい行にする
      */}
      <PageHeader
        title={
          <>
            <span className="block text-sm font-normal text-sub">{SITE.examLabel}（DVA-C03）</span>
            解説記事
          </>
        }
        description={`${SITE.examLabel}（DVA-C03）の試験と勉強のしかたを解説します。`}
      />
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
