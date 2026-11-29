/*
  ================================================================
  /words/quiz：用語の4択クイズ（意味 → 用語・用語 → 意味）
  ================================================================
  画面の動き（選ぶ・正誤・記録）は部品 WordStudy（"use client"）が受け持ちます。
  誤答の選択肢は、同じ章やまちがえやすい用語から選ぶので、選んだ章の外の用語も含めて、すべての用語を渡します
  （packages/bio-core/src/word-quiz.ts）。
*/

import { FIELDS } from "@study-shiken/bio-core/fields";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PageHeader } from "@/components/ui/Card";
import { WordStudy } from "@/components/words/WordStudy";
import { allStudyTerms } from "@/lib/words";
import { noindexMetadata } from "@/lib/seo";

/*
  4択を選ぶ「操作の画面」で、サーバーで作る HTML には読む中身（用語の意味の一覧）がないため、検索には載せない
  （noindex、リンクはたどってよい。sitemap.xml にも載せない）。用語の意味を検索から読みに来る人には、
  中身のある /words・章の一覧・用語のページを見てもらう（同じ内容のページどうしで検索の評価を分け合わないように）。
*/
export const metadata = noindexMetadata({
  title: "用語の4択クイズ（生物基礎）",
  description: "生物基礎の用語の4択クイズ。意味から用語、用語から意味を選びます。まちがえやすい用語が選択肢に出ます。登録なし、記録はこの端末の中だけ。",
});

/** クイズのページ */
export default function QuizPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "用語", href: "/words" },
          { name: "4択クイズ", href: "/words/quiz" },
        ]}
      />
      <PageHeader title="用語の4択クイズ" description="4つの中から1つ選びます。まちがえた用語は、少しあとにもう一度出ます。" />
      <WordStudy mode="quiz" terms={allStudyTerms()} chapters={FIELDS.map((f) => ({ id: f.id, name: f.name }))} />
    </main>
  );
}
