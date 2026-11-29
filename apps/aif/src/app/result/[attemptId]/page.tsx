/*
  ================================================================
  /result/[attemptId]：過去の受験の見直し（2026-11-29。ログインした人の、本人の受験だけ）
  ================================================================
  マイページの「受験の履歴」から開きます。中身（解答・正解・解説）は本人ごとに違うので、サーバーでは作らず、
  ブラウザ側の部品 ReviewView が Lambda getAifReview から読みます（本人の受験かどうかは Lambda が確かめる）。
  [attemptId] は URL の一部で、Next.js 16 では params は Promise です。<Suspense> の中で読みます（/sets/[setId] と同じ）。
*/

import { Suspense } from "react";

import { ReviewView } from "@/components/mypage/ReviewView";

export const metadata = { title: "受験の見直し", robots: { index: false, follow: false } };

/**
 * 見直しのページ（外枠）。
 *
 * @param props.params URL の [attemptId] の値（Promise）
 */
export default function ResultPage({ params }: PageProps<"/result/[attemptId]">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        {params.then(({ attemptId }) => (
          <ReviewView attemptId={attemptId} />
        ))}
      </Suspense>
    </main>
  );
}
