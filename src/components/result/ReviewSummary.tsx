/*
  ================================================================
  ReviewSummary：過去の受験の「得点と正誤だけ」を表示する
  ================================================================
  無料会員が、有料セットの直近1回の受験を見直すときに使います（Lambda getReview の level "summary"）。

  この形のときは、サーバーが正解・解説を返してきません。
  有料セットの解説は有料会員だけが見られる決まりで、その判定はサーバー（getReview）が行います
  （CLAUDE.md の「絶対に守るルール」1・2）。この部品は、届いた得点と正誤を並べるだけです。

  正誤は色だけでなく、◯・× の記号と「正解」「不正解」の文字でも示します。
  色の見分けがつきにくい人にも分かるようにするためです。

  ボタンなどの動きはないので、"use client" は付けていません
  （呼び出し元の ResultScreen がブラウザ側の部品なので、ここもブラウザで動きます）。
*/

import Link from "next/link";

import { formatDuration } from "../../../shared/exam-session";
import type { ReviewResponse } from "../../../shared/types/mypage";

/** getReview の返り値のうち、level が "summary" のもの */
export type ReviewSummaryData = Extract<ReviewResponse, { level: "summary" }>;

/**
 * 得点・正解数・かかった時間と、問題番号ごとの正誤を表示する。
 *
 * @param props.review getReview の返り値（level "summary"）
 */
export function ReviewSummary({ review }: { review: ReviewSummaryData }) {
  const { attempt, questions } = review;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold text-navy">結果：{attempt.title}</h1>
      <p className="mb-6 text-sm text-sub">
        提出：{new Date(attempt.submittedAt).toLocaleString("ja-JP")}　かかった時間：
        {formatDuration(attempt.durationSec)}
      </p>

      {/* 得点（模擬試験は1000点換算。練習は score が null なので、正解数だけ） */}
      <section className="mb-6 rounded-md border border-line bg-paper p-5" aria-label="得点" data-testid="score">
        {attempt.score !== null ? (
          <p className="text-3xl font-bold">
            {attempt.score}
            <span className="text-lg font-normal"> / 1000点</span>
            <span className="ml-3 text-base font-normal text-sub">
              （{attempt.correctCount} / {attempt.total}問 正解）
            </span>
          </p>
        ) : (
          <p className="text-3xl font-bold">
            {attempt.correctCount}
            <span className="text-lg font-normal"> / {attempt.total}問 正解</span>
          </p>
        )}
      </section>

      {/* 正誤一覧（解説がないので、押して移動するリンクにはしない） */}
      <section className="mb-6" aria-labelledby="summary-list-title">
        <h2 id="summary-list-title" className="mb-2 text-lg font-bold">
          正誤一覧
        </h2>
        <ol className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1.5" data-testid="summary-list">
          {questions.map((q) => (
            <li
              key={q.no}
              className={`flex flex-col items-center justify-center rounded border-2 py-1 text-xs ${
                q.correct ? "border-ok text-ok" : "border-ng text-ng"
              }`}
            >
              <span className="font-bold text-ink">問{q.no}</span>
              <span className="text-base leading-tight">
                <span aria-hidden>{q.correct ? "○" : "×"}</span> {q.correct ? "正解" : "不正解"}
              </span>
              <span className="text-sub">解答：{q.chosen ?? "なし"}</span>
            </li>
          ))}
        </ol>
      </section>

      <p className="mb-6 rounded border border-line bg-white px-3 py-2 text-sm">
        有料セットの解説は、有料会員になると見られます。
        <Link href="/pricing" className="text-navy underline">
          料金プランを見る
        </Link>
      </p>

      <div className="flex flex-wrap gap-3">
        <Link href={`/sets/${attempt.setId}`} className="rounded bg-navy px-4 py-2 font-bold text-white hover:bg-navy2">
          もう一度解く
        </Link>
        <Link href="/mypage" className="rounded border border-line bg-white px-4 py-2 hover:border-navy">
          マイページへ
        </Link>
      </div>
    </main>
  );
}
