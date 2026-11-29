/*
  ================================================================
  /words/cards：用語のカード（表に用語、めくると意味。「覚えた／まだ」）
  ================================================================
  画面の動き（めくる・記録）は部品 WordStudy（"use client"）が受け持ちます。
  このページ（サーバー）は、すべての用語のうち、カードに要る項目だけ（src/lib/words.ts の toStudyTerm）を渡します。
  用語は答えを隠す必要がない学習用のデータなので、ブラウザに渡してかまいません。
*/

import { FIELDS } from "@study-shiken/bio-core/fields";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PageHeader } from "@/components/ui/Card";
import { WordStudy } from "@/components/words/WordStudy";
import { allStudyTerms } from "@/lib/words";
import { noindexMetadata } from "@/lib/seo";

/*
  カードをめくる「操作の画面」で、サーバーで作る HTML には読む中身（用語の意味の一覧）がないため、検索には載せない
  （noindex、リンクはたどってよい。sitemap.xml にも載せない）。用語の意味を検索から読みに来る人には、
  中身のある /words・章の一覧・用語のページを見てもらう（同じ内容のページどうしで検索の評価を分け合わないように）。
*/
export const metadata = noindexMetadata({
  title: "用語カード（生物基礎）",
  description: "生物基礎の用語を、カードで覚えます。表に用語、めくると意味。覚えていない用語ほど早く、覚えた用語は間をあけてまた出ます。記録はこの端末の中だけ。",
});

/** カードのページ */
export default function CardsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "用語", href: "/words" },
          { name: "カード", href: "/words/cards" },
        ]}
      />
      <PageHeader title="用語カード" description="用語を見て意味を思い出してから、カードをめくります。思い出せたら「覚えた」、あやしければ「まだ」。" />
      <WordStudy mode="cards" terms={allStudyTerms()} chapters={FIELDS.map((f) => ({ id: f.id, name: f.name }))} />
    </main>
  );
}
