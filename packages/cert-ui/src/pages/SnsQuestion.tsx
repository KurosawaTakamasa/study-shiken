/*
  ================================================================
  答えのページ（/q/<配信の問題の ID>）の中身（S-2。支援士・CLF・SAA・AWS AI・AIB の5つのサイトで共通）
  ================================================================
  X の「今日の1問」（夜 21:00 の枠）の投稿のリンクから来た人が、ログインなしで1問を解き、その場で正解と解説を見られるページです。
  最後に、そのサイトの模擬試験・分野別の練習へ案内します。形は基本情報のページ（apps/fe/src/app/q/[questionId]/page.tsx）を手本にしています。
  各アプリの src/app/q/[questionId]/page.tsx は、ここの部品に、そのサイトの設定・配信の問題・採点の関数を渡すだけです。

  ■ 配信の問題だけ（練習・模擬試験の問題の ID は 404）
    出してよい問題は cert-ui/src/lib/sns.ts の getPublicBody で決めます（ID の形・本番では確認済みだけ）。
    ID を順に試すだけで、セットの中で解くはずの問題を前もって見られてしまわないようにするためです。

  ■ 正解・解説は、採点のあとに届く（配信の翌日からは、最初から載せる）
    配信の当日まで、このページの HTML に入れるのは本文だけです。正解・解説は「解答する」を押したあとに、
    サーバーの関数（各アプリの actions.ts）が返します。
    配信の翌日からは、検索から来た人にも内容が伝わるよう、解説を最初から HTML に入れ、「正解と解説を見る」を押すまで閉じておきます
    （基本情報と同じ決まり。cert-core の isSnsExplanationPublic）。

  ■ 「今日」は、見に来たときに決める
    問題文の部分は、ビルドのときに作っておきます。「配信が終わったか」は日によって変わるので、解説の部分だけを <Suspense> で分け、
    connection()（「ここから先は、見に来た人がいるときに動かす」という印）のあとで今日の日付を読みます（基本情報と同じ）。
*/

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { snsDomainName, snsLabels, SNS_EXAM_LABELS, type SnsBody, type SnsKey } from "@study-shiken/cert-core/sns";
import { explBlocksOf } from "@study-shiken/cert-core/explanation";

import { CodeBlockView } from "../components/CodeBlockView";
import { ExplanationView, QuestionBlocksView } from "../components/ExplanationView";
import { SnsAnswerPanel } from "../components/sns/SnsAnswerPanel";
import { Card, PageHeader } from "../components/ui/Card";
import { jstToday } from "../lib/sns-proxy";
import type { SnsContent, SnsGradeAction } from "../lib/sns";

/** 答えのページが使う、サイトの設定（CertSite の一部。AWS AI のサイトは自分の値で作る） */
export type SnsSite = {
  /** サイトの名前（例：「AWS クラウドプラクティショナー模試」） */
  appName: string;
};

/** 投稿の画像の大きさ（画像の部品 sns-image.tsx と同じ。4:3） */
const SNS_IMAGE_SIZE = { width: 1200, height: 900 };

/**
 * 問題の番号（"clf-sns-0005" → 5）。題名と見出しに使う。
 *
 * @param id 配信の問題の ID
 */
export function snsQuestionNumber(id: string): number {
  return Number(id.slice(id.lastIndexOf("-") + 1));
}

/**
 * ページの題名（例：「今日の1問 No.5：クラウドのコンセプト」）。題名（<title>）と見出し（h1）の両方に使う。
 * 問題のテーマ（topic）は解き方の手がかりになることがあるので入れず、分野の名前だけにします（基本情報と同じ考え方）。
 *
 * @param body 問題の本文
 */
function snsTitle(body: SnsBody): string {
  return `今日の1問 No.${snsQuestionNumber(body.id)}：${snsDomainName(body.exam, body.domain)}`;
}

/**
 * ページの題名・説明と、リンクを貼ったときのカード（OGP）の画像（投稿と同じ x-image）。
 *
 * @param site サイトの設定
 * @param content その試験の配信の問題
 * @param questionId URL の問題の ID
 */
export function snsMetadata(site: SnsSite, content: SnsContent, questionId: string): Metadata {
  const body = content.getPublicBody(questionId);
  if (!body) return { title: "問題が見つかりません", robots: { index: false } };
  const path = `/q/${body.id}`;
  const title = snsTitle(body);
  const description = `${SNS_EXAM_LABELS[body.exam]}の練習問題（今日の1問 No.${snsQuestionNumber(body.id)}）。ログインなしで解けて、正解と解説が見られます。`;
  const image = { url: `${path}/x-image`, ...SNS_IMAGE_SIZE, alt: `今日の1問。${SNS_EXAM_LABELS[body.exam]}の問題` };
  return {
    title: `${title}｜${site.appName}`,
    description,
    alternates: { canonical: path },
    openGraph: { type: "article", locale: "ja_JP", url: path, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** リンクの見た目（下線つき。色だけでリンクだと伝えないため。押しやすいよう高さ 44px 以上） */
const LINK_CLASS =
  "inline-flex min-h-11 items-center text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 答えのページの中身（問題1問分）。各アプリのページが、<Suspense> の中で URL の値を読んでから呼ぶ。
 *
 * @param props.content その試験の配信の問題
 * @param props.questionId URL の問題の ID
 * @param props.grade 採点するサーバーの関数（"use server"）
 * @param props.getKey 問題の ID → 正解・解説（サーバーだけが読むファイルから。配信の翌日からの解説に使う）
 */
export function SnsQuestionBody({
  content,
  questionId,
  grade,
  getKey,
}: {
  content: SnsContent;
  questionId: string;
  grade: SnsGradeAction;
  getKey: (id: string) => SnsKey | undefined;
}) {
  // 出してよい配信の問題だけ。それ以外（練習・模擬試験の問題の ID など）は 404（notFound() は 404 のページを出して処理を止める関数）
  const body = content.getPublicBody(questionId);
  if (!body) notFound();

  const labels = snsLabels(body.exam).slice(0, body.choices.length);
  const domainLabel = `分野${body.domain}：${snsDomainName(body.exam, body.domain)}`;
  return (
    <>
      <PageHeader
        title={snsTitle(body)}
        description={`${SNS_EXAM_LABELS[body.exam]}の練習問題です。答えを選んで「解答する」を押すと、正解と解説が見られます。`}
      />
      <article aria-label="問題" className="mb-4 rounded-lg border border-line bg-paper p-4 shadow-sm max-sm:p-3 sm:p-6" data-testid="sns-question">
        <p className="mb-1 text-xs text-sub">{domainLabel}</p>
        {/* whitespace-pre-wrap ＝ 問題文の改行をそのまま出す */}
        <p className="jp-text mb-4 whitespace-pre-wrap">{body.question}</p>
        {body.code && <CodeBlockView code={body.code} className="mb-4" />}
        {body.blocks && body.blocks.length > 0 && <QuestionBlocksView blocks={body.blocks} className="mb-4" />}
      </article>
      {/* ブラウザの部品に渡すのは、問題の ID・選択肢・記号・正解の数だけ（正解・解説は渡さない） */}
      <SnsAnswerPanel
        questionId={body.id}
        choices={body.choices}
        labels={labels}
        answerCount={body.answerCount}
        domainLabel={domainLabel}
        topic={body.topic}
        grade={grade}
      />
      {/* 配信が終わった問題だけ、正解と解説を最初から載せる（見に来たときに決めるので、Suspense で分ける） */}
      <Suspense fallback={null}>
        <PastExplanation content={content} body={body} getKey={getKey} />
      </Suspense>
      <Card as="section" aria-labelledby="sns-next-heading" className="mt-6" data-testid="sns-next">
        <h2 id="sns-next-heading" className="section-title mb-2">
          ほかの問題も解く
        </h2>
        <p className="mb-2 text-sm">このサイトでは、本番に近い模擬試験と、分野ごとの練習がすべて無料で解けます。</p>
        <ul className="space-y-1">
          <li>
            <Link href="/mock" className={LINK_CLASS}>
              模擬試験を解く
            </Link>
          </li>
          <li>
            <Link href="/practice" className={LINK_CLASS}>
              分野別の練習を解く
            </Link>
          </li>
          <li>
            <Link href="/" className={LINK_CLASS}>
              トップへ
            </Link>
          </li>
        </ul>
      </Card>
    </>
  );
}

/**
 * 配信が終わった問題の、正解と解説（「正解と解説を見る」を押すと開く）。配信の当日まで（まだ解いてほしい日）は何も出さない。
 * <details>・<summary> は、HTML にはじめからある「押すと開く・閉じる」の部品です（JavaScript なしで動き、閉じていても検索エンジンは読める）。
 *
 * @param props.content その試験の配信の問題
 * @param props.body 問題の本文（出してよいと確かめ済みのもの）
 * @param props.getKey 問題の ID → 正解・解説
 */
async function PastExplanation({ content, body, getKey }: { content: SnsContent; body: SnsBody; getKey: (id: string) => SnsKey | undefined }) {
  // ここから先は、見に来た人がいるときに動かす（ビルドのときの日付で決めないため）
  await connection();
  if (!content.isExplanationPublic(body.id, jstToday())) return null;
  const key = getKey(body.id);
  const date = content.deliveredOn(body.id);
  if (!key || !date) return null;

  return (
    <Card as="section" aria-labelledby="sns-past-heading" className="mt-6" data-testid="sns-past-explanation">
      <h2 id="sns-past-heading" className="section-title mb-2">
        正解と解説
      </h2>
      <p className="mb-3 text-sm text-sub">{date.replaceAll("-", "/")} に配信した問題です。まず自分で解いてから開くと、力試しになります。</p>
      <details>
        <summary className="min-h-11 cursor-pointer py-2 font-bold text-navy underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel">
          正解と解説を見る
        </summary>
        <div className="mt-3 space-y-3 text-sm">
          <p>
            正解：<span className="font-bold">{key.answer.join("・")}</span>
          </p>
          <ExplanationView expl={explBlocksOf(key)} />
          {key.choiceNotes && key.choiceNotes.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 leading-relaxed">
              {key.choiceNotes.map(([label, note]) => (
                <li key={label}>
                  {label}：{note}
                </li>
              ))}
            </ul>
          )}
        </div>
      </details>
    </Card>
  );
}
