/*
  ================================================================
  /articles：解説記事の一覧
  ================================================================
  科目Bについての解説記事を並べるページです。記事の題名と説明は src/lib/articles.ts から読みます
  （記事を足すときは、そちらの一覧に1件足す）。
  だれが見ても同じ内容なので、サーバーコンポーネントです。
*/

import Link from "next/link";

import { Card, PageHeader } from "@/components/ui/Card";
import { ARTICLES, formatArticleDate } from "@/lib/articles";
import { publicPage } from "@/lib/seo";

// 題名・説明・正規の URL（src/lib/seo.ts）
export const metadata = publicPage(
  "/articles",
  "科目Bの解説記事",
  "基本情報技術者試験 科目Bの形式・出題範囲・時間配分などを、IPA の公式資料をもとに説明する記事の一覧です。",
);

/** 解説記事の一覧のページ */
export default function ArticlesPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader
        title="科目Bの解説記事"
        description="基本情報技術者試験 科目Bの形式や、練習の進め方を説明する記事です。試験の制度や数字は、IPA の公式資料で確かめて書いています。"
      />
      <ul className="space-y-4">
        {ARTICLES.map((a) => (
          <li key={a.slug}>
            <Card as="article">
              <h2 className="text-lg font-bold">
                <Link
                  href={`/articles/${a.slug}`}
                  className="text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
                >
                  {a.title}
                </Link>
              </h2>
              <p className="mt-2 text-sm">{a.description}</p>
              <p className="mt-2 text-xs text-sub">
                更新日：<time dateTime={a.updated}>{formatArticleDate(a.updated)}</time>
              </p>
            </Card>
          </li>
        ))}
      </ul>
    </main>
  );
}
