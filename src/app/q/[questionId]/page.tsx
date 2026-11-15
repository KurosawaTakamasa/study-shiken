/*
  ================================================================
  /q/[questionId]：公開の問題ページ（SNS の「今日の1問」の答えと解説）
  ================================================================
  X の投稿のリンクから来た人が、ログインなしで1問を解き、その場で正解と解説を見られるページです
  （docs/spec/05-operations.md 6-3）。最後に、無料の模擬試験・練習へ案内します。

  ■ 配信専用の問題だけ
    表示するのは、SNS の配信専用の問題（sns-0001〜）だけです。問題プールの問題（alg-0001 など）は 404 にします。
    問題プールには有料の問題があり、ID を順に試すだけで見られてしまうと、お金を払った人に不公平になるためです。

  ■ 正解・解説は、採点のあとに届く
    このページ（サーバー側で作る HTML）に入れるのは、本文だけです。
    正解・解説は、「解答する」を押したあとに、サーバーの関数（actions.ts）が返します。

  ■ サーバー側とブラウザ側の分け方
    問題文は、だれが見ても同じなので、サーバー側で作ります（このファイル）。
    解答の選択と採点の結果は、ブラウザ側の部品（SnsAnswerPanel）に分けています。
*/

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { QuestionView } from "@/components/question/QuestionView";
import { PageHeader } from "@/components/ui/Card";
import { NOINDEX } from "@/lib/seo";
import { SNS_IMAGE_SIZE } from "@/lib/sns-image";
import { allSnsQuestionIds, getPublicSnsBody } from "@/lib/sns-questions";
import { CATEGORY_LABELS, DIFFICULTY_LABELS } from "@/types/question";

import { SITE_NAME } from "../../../../shared/brand";
import { SnsAnswerPanel } from "./SnsAnswerPanel";

/*
  generateStaticParams ＝ ビルドのときに作っておくページの一覧を Next.js に教える関数です。
  配信専用の問題は content/sns/ にある数と決まっているので、すべてビルド時に作ります
  （src/app/sets/[setId]/page.tsx と同じ考え方）。
*/
export function generateStaticParams() {
  return allSnsQuestionIds().map((questionId) => ({ questionId }));
}

/**
 * ページの題名・説明と、リンクを貼ったときのカード（OGP）の画像。
 * 題名や説明には、答えの手がかりになる言葉（問題のテーマなど）を入れません。
 * カードの画像は、投稿に使うのと同じ「今日の1問」の画像（/q/[問題ID]/x-image）です。
 */
export async function generateMetadata({ params }: PageProps<"/q/[questionId]">): Promise<Metadata> {
  const { questionId } = await params;
  const body = getPublicSnsBody(questionId);
  if (!body) return { title: "問題が見つかりません", robots: NOINDEX };

  const path = `/q/${body.id}`;
  const title = `今日の1問（科目B・${CATEGORY_LABELS[body.category]}）`;
  const description = `基本情報技術者試験 科目B の${CATEGORY_LABELS[body.category]}の問題を1問、ログインなしで解けます。答えを選ぶと、正解と解説をその場で確認できます。`;
  const image = {
    url: `${path}/x-image`,
    ...SNS_IMAGE_SIZE,
    alt: `今日の1問。基本情報技術者試験 科目B・${CATEGORY_LABELS[body.category]}の問題`,
  };
  return {
    title,
    description,
    alternates: { canonical: path },
    // ページで openGraph を書くと、レイアウトの openGraph は丸ごと置き換わるので、サイト名なども書く（src/lib/articles.ts と同じ）
    openGraph: { type: "article", siteName: SITE_NAME, locale: "ja_JP", url: path, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/**
 * 公開の問題ページ。
 * params（URL の値）は Promise なので、<Suspense> の中で読みます（理由は src/app/sets/[setId]/page.tsx の説明と同じ）。
 */
export default function SnsQuestionPage({ params }: PageProps<"/q/[questionId]">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        {params.then(({ questionId }) => (
          <SnsQuestion questionId={questionId} />
        ))}
      </Suspense>
    </main>
  );
}

/**
 * 問題1問分の表示。
 *
 * @param props.questionId URL の問題ID
 */
function SnsQuestion({ questionId }: { questionId: string }) {
  // 配信専用で、公開してよい問題だけ。それ以外は 404（notFound() は、404 のページを出して処理を止める関数）
  const body = getPublicSnsBody(questionId);
  if (!body) notFound();

  return (
    <>
      <PageHeader
        title="今日の1問"
        description={`基本情報技術者試験 科目B・${CATEGORY_LABELS[body.category]}（${DIFFICULTY_LABELS[body.difficulty]}）。答えを選んで「解答する」を押すと、正解と解説が見られます。`}
      />
      <article
        aria-label="問題"
        className="mb-4 rounded-lg border border-line bg-paper p-4 shadow-sm sm:p-6"
        data-testid="sns-question"
      >
        <QuestionView question={body} />
      </article>
      {/* ブラウザ側の部品に渡すのは、問題ID と選択肢の数だけ（正解・解説は渡さない） */}
      <SnsAnswerPanel questionId={body.id} optionCount={body.optionCount} />
    </>
  );
}
