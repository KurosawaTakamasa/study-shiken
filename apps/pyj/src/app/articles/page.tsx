/*
  ================================================================
  /articles：解説記事の一覧（Python 3 実践試験。G検定のアプリの /articles と同じ形。2026-12-15 の PY-5）
  ================================================================
  記事の題名と説明は src/lib/articles.ts の ARTICLES から読みます（記事のページと食い違わないように）。
  だれが見ても同じ内容なので、サーバーコンポーネントです。

  PY-4 では、記事を書くまでの「準備中」のページ（noindex）でした。PY-5 で記事を書いたので、G検定と同じ一覧のページにしました。
  検索に載せるかどうかは、ほかのページと同じく src/lib/site.ts の indexable で決まります（公開〈PY-6〉までは noindex）。
  非公式の表示（開発者の決定 Q2）は、一覧の説明にも出します。
*/

import { Card, PageHeader } from "@study-shiken/ui/Card";
import Link from "next/link";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ARTICLES, formatArticleDate } from "@/lib/articles";
import { sitePageMetadata } from "@/lib/seo";
import { UNOFFICIAL_NOTE } from "@/lib/site";

// 題名・説明・正規の URL・SNS のカード（src/lib/seo.ts の sitePageMetadata）
export const metadata = sitePageMetadata({
  title: "Python 3 実践試験 解説記事",
  description:
    "Python 3 エンジニア認定実践試験の形式・合格ライン・受験料、章ごとの出題数、勉強のしかた、Python 3.14 で変わったところ、基礎試験との違いを、協会の公式の情報と Python の公式ドキュメントをもとに解説します。",
  path: "/articles",
});

/** 記事の一覧のページ */
export default function ArticlesPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "解説記事", href: "/articles" }]} />
      {/*
        見出し（h1）に試験の名前を入れる（検索から来た人と検索エンジンに、何の試験のページかを伝えるため）。
        見た目を短く保つため、試験の名前は h1 の中の小さい行にする（G検定と同じ）
      */}
      <PageHeader
        title={
          <>
            <span className="block text-sm font-normal text-sub">Python 3 エンジニア認定実践試験</span>
            解説記事
          </>
        }
        description={`Python 3 実践試験の中身と勉強のしかたを解説します。${UNOFFICIAL_NOTE}`}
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
