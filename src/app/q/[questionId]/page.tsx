/*
  ================================================================
  /q/[questionId]：公開の問題ページ（SNS の「今日の1問」の答えと解説）
  ================================================================
  X の投稿のリンクから来た人が、ログインなしで1問を解き、その場で正解と解説を見られるページです
  （docs/spec/05-operations.md 6-3）。最後に、模擬試験・練習（どれも無料）へ案内します。

  ■ 配信専用の問題だけ
    表示するのは、SNS の配信専用の問題（sns-0001〜）だけです。問題プールの問題（alg-0001 など）は 404 にします。
    問題プールの問題は、模擬試験・練習のセットの中で解くためのものです。ID を順に試すだけで1問ずつ見られてしまうと、
    セットの問題を前もって見られてしまうためです（もとは、有料の問題を守るための決まりでした）。

  ■ 正解・解説は、採点のあとに届く（配信の翌日からは、最初から載せる）
    配信の当日までは、このページ（サーバー側で作る HTML）に入れるのは、本文だけです。
    正解・解説は、「解答する」を押したあとに、サーバーの関数（actions.ts）が返します。
    配信の翌日からは、検索エンジンにも内容が伝わるよう、解説を最初から HTML に入れます。
    画面では「正解と解説を見る」を押すまで閉じておきます（2026-11-16 の SEO の更新。PastExplanation）。

  ■ 「今日」は、見に来たときに決める
    問題文の部分は、ビルドのときに作っておきます（静的）。ところが「配信が終わったか」は日によって変わるので、
    ビルドのときの日付で決めると、次にビルドするまで解説が出ません。
    そこで、解説の部分だけを <Suspense> で分け、connection()（「ここから先は、見に来た人がいるときに動かす」という印）
    のあとで今日の日付を読みます。Next.js（Cache Components）は、問題文の部分を前もって作り、解説の部分だけを
    見に来たときに作って、同じ HTML の続きとして送ります（部分的な事前レンダリング）。検索エンジンも、その続きまで読みます。

  ■ サーバー側とブラウザ側の分け方
    問題文は、だれが見ても同じなので、サーバー側で作ります（このファイル）。
    解答の選択と採点の結果は、ブラウザ側の部品（SnsAnswerPanel）に分けています。
*/

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ExplanationView } from "@/components/question/ExplanationView";
import { QuestionView } from "@/components/question/QuestionView";
import { Card, PageHeader } from "@/components/ui/Card";
import { NOINDEX } from "@/lib/seo";
import { getPastSnsExplanation } from "@/lib/sns-explanations";
import { SNS_IMAGE_SIZE } from "@/lib/sns-image";
import { allSnsQuestionIds, getPublicSnsBody, snsQuestionNumber } from "@/lib/sns-questions";
import { CATEGORY_LABELS, DIFFICULTY_LABELS, SUB_CATEGORY_LABELS, type QuestionBody } from "@/types/question";

import { SITE_NAME } from "../../../../shared/brand";
import { jstDate } from "../../../../shared/date";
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
 * 問題文の先頭を、検索結果の説明文に使う長さ（80文字くらい）に切る。
 * 問題文の中の書き方（{{a}} ＝ 空欄、**語句** ＝ 太字）は、ふつうの文字に直す。
 *
 * @param body 問題の本文
 * @returns 説明文に使う文
 */
function leadExcerpt(body: QuestionBody): string {
  const lead = body.blocks.find((b) => b.t === "lead");
  const text = lead && "text" in lead ? lead.text : "";
  const plain = text.replace(/\{\{([^{}]*)\}\}/g, "［$1］").replace(/\*\*(.+?)\*\*/g, "$1");
  return plain.length > 80 ? `${plain.slice(0, 80)}…` : plain;
}

/**
 * 問題ページの題名（例：「今日の1問 No.1：配列（アルゴリズム・基礎）」）。
 * ページの題名（<title>）と、画面のいちばん大きな見出し（h1）の両方に使います。
 *
 * ■ なぜ h1 にも同じものを使うのか（2026-11-18 の SEO の更新）
 *   以前の h1 は「今日の1問 No.◯」だけで、どの問題ページも見出しから中身（分野）がわかりませんでした。
 *   検索エンジンは、題名と h1 が同じ内容を表していると「このページは何についてか」を読み取りやすいので、そろえます。
 * ■ 「科目B・」は入れない（2026-11-18）
 *   以前は「（科目B・情報セキュリティ・応用）」のように書いていましたが、後ろに付くサイトの名前と合わせて
 *   60字を超えるページがあり、検索結果で後ろが切れていました。「科目B」は説明文にあるので、題名からは外します。
 *
 * @param body 問題の本文
 * @returns 題名
 */
function snsQuestionTitle(body: QuestionBody): string {
  const category = body.category === "algorithm" ? "アルゴリズム" : "情報セキュリティ";
  return `今日の1問 No.${snsQuestionNumber(body.id)}：${SUB_CATEGORY_LABELS[body.subCategory]}（${category}・${DIFFICULTY_LABELS[body.difficulty]}）`;
}

/**
 * ページの題名・説明と、リンクを貼ったときのカード（OGP）の画像。
 *
 * ■ ページごとに違う題名・説明にする（2026-11-15 の SEO の更新）
 *   以前は、198 ページがすべて同じ題名・説明で、検索エンジンから「同じ内容のページがたくさんある」と見られやすかった。
 *   そこで、題名には番号・細かい分野・難易度を、説明には問題文の先頭を入れて、ページごとに違うものにした。
 * ■ 答えの手がかりは入れない
 *   問題のテーマ（theme）は、解き方の手がかりになることがあるので入れない。
 *   細かい分野（「配列」「探索」など）と問題文の先頭は、ページを開けば見える情報なので、入れても答えは漏れない。
 *
 * カードの画像は、投稿に使うのと同じ「今日の1問」の画像（/q/[問題ID]/x-image）です。
 */
export async function generateMetadata({ params }: PageProps<"/q/[questionId]">): Promise<Metadata> {
  const { questionId } = await params;
  const body = getPublicSnsBody(questionId);
  if (!body) return { title: "問題が見つかりません", robots: NOINDEX };

  const path = `/q/${body.id}`;
  const title = snsQuestionTitle(body);
  const description = `${leadExcerpt(body)} 基本情報技術者試験 科目Bの練習問題。ログインなしで解けて、答えを選ぶと正解と解説が見られます。`;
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

  const no = snsQuestionNumber(body.id);
  return (
    <>
      {/* パンくず：トップ ＞ 今日の1問（一覧 /q）＞ この問題。検索結果に道のりが出ることがある（Breadcrumbs.tsx） */}
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "今日の1問", href: "/q" },
          { name: `No.${no}`, href: `/q/${body.id}` },
        ]}
      />
      {/*
        見出し（h1）には分野と難易度が入っている（snsQuestionTitle）。
        説明文にも同じことを書くと、スマホでは同じ情報が2回続き、問題文までが遠くなるので、
        説明文は操作の案内だけにしている。
      */}
      <PageHeader
        title={snsQuestionTitle(body)}
        description="基本情報技術者試験 科目Bの練習問題です。答えを選んで「解答する」を押すと、正解と解説が見られます。"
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
      {/* 配信が終わった問題だけ、正解と解説を最初から載せる（見に来たときに決めるので、Suspense で分ける） */}
      <Suspense fallback={null}>
        <PastExplanation questionId={body.id} />
      </Suspense>
    </>
  );
}

/**
 * 配信が終わった問題の、正解と解説（「正解と解説を見る」を押すと開く）。
 * 配信の当日まで（まだ解いてほしい日）は、何も出しません。
 *
 * <details> と <summary> は、HTML にはじめからある「押すと開く・閉じる」の部品です。
 * JavaScript を使わずに動き、キーボードでも操作でき、読み上げソフトにも「開閉できる」と伝わります。
 * 閉じていても、中身は HTML に入っているので、検索エンジンは解説まで読めます。
 *
 * @param props.questionId 問題ID（公開してよいと確かめ済みのもの）
 */
async function PastExplanation({ questionId }: { questionId: string }) {
  // ここから先は、見に来た人がいるときに動かす（ビルドのときの日付で決めないため。ファイル先頭の説明）
  await connection();
  const past = getPastSnsExplanation(questionId, jstDate(new Date()));
  if (!past) return null;

  return (
    <Card as="section" aria-labelledby="sns-past-heading" className="mt-6" data-testid="sns-past-explanation">
      <h2 id="sns-past-heading" className="mb-2 text-lg font-bold text-navy">
        正解と解説
      </h2>
      <p className="mb-3 text-sm text-sub">
        {past.date.replaceAll("-", "/")} に配信した問題です。まず自分で解いてから開くと、力試しになります。
      </p>
      <details>
        <summary className="min-h-11 cursor-pointer py-2 font-bold text-navy underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel">
          正解と解説を見る
        </summary>
        <div className="mt-3">
          <ExplanationView questionKey={past.key} />
        </div>
      </details>
    </Card>
  );
}
