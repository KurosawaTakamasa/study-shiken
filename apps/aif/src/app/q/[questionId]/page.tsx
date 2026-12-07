/*
  ================================================================
  /q/[questionId]：X の「今日の1問」の答えのページ（S-2。docs/spec/18-sns-multi-exam.md）
  ================================================================
  夜 21:00 の投稿のリンクから来た人が、ログインなしで1問を解き、正解と解説を見られるページです。
  中身は、5つの試験のサイトで共通の部品（packages/cert-ui/src/pages/SnsQuestion.tsx）。決まりの説明もそちらにあります。
    - 出すのは配信の問題（aif-sns-0001 の形）だけ。練習・模擬試験の問題の ID は 404（ID を順に試して、前もって見られないように）
    - 正解・解説は採点のあと（配信の翌日からは、最初から載せて閉じておく）

  ■ params を <Suspense> の中で読む理由
    Cache Components が有効なので、URL の値で変わる部分は <Suspense> の中で読みます（src/app/sets/[setId]/page.tsx と同じ書き方）。
*/

import { snsStaticParams } from "@study-shiken/cert-ui/sns";
import { SnsQuestionBody, snsMetadata } from "@study-shiken/cert-ui/pages/SnsQuestion";
import { Suspense } from "react";

import { APP_NAME } from "@/lib/brand";
import { SNS } from "@/lib/sns";
import { getSnsKey } from "@/lib/sns-keys.server";

import { gradeSnsQuestion } from "./actions";

/**
 * ページの題名・説明・カードの画像。generateMetadata ＝ URL の値によって変わる題名などを作る、Next.js の決まった名前の関数。
 *
 * @param props.params URL の [questionId] の値（Promise）
 */
export async function generateMetadata({ params }: PageProps<"/q/[questionId]">) {
  const { questionId } = await params;
  return snsMetadata({ appName: APP_NAME }, SNS, questionId);
}

/**
 * ビルドのときに作るページの一覧（出してよい配信の問題。まだなければ、代わりの ID を1つ）。
 * 知らない ID は、src/proxy.ts がページを作る前に 404 へ回します。
 */
export function generateStaticParams() {
  return snsStaticParams(SNS);
}

/**
 * 答えのページ（外枠）。中身は <Suspense> の中で URL の値を読んでから作る。
 *
 * @param props.params URL の [questionId] の値（Promise）
 */
export default function SnsQuestionPage({ params }: PageProps<"/q/[questionId]">) {
  return (
    // data-focus-screen ＝ 問題を解く画面の印（暗い表示と下のタブバーを使わない。packages/ui/src/mobile.css）
    // data-dark-ok ＝ 模試ではない練習の画面なので、暗い表示は選べる印（タブバーは出さないまま。2026-12-07 開発者の依頼）
    <main className="mx-auto w-full max-w-3xl px-4 py-8" data-focus-screen data-dark-ok>
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        {params.then(({ questionId }) => (
          <SnsQuestionBody content={SNS} questionId={questionId} grade={gradeSnsQuestion} getKey={getSnsKey} />
        ))}
      </Suspense>
    </main>
  );
}
