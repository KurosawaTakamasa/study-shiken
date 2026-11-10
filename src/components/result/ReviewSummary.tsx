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
  見た目は docs/design/guidelines.md（M5 のデザインの決まり）に合わせています。

  ボタンなどの動きはないので、"use client" は付けていません
  （呼び出し元の ResultScreen がブラウザ側の部品なので、ここもブラウザで動きます）。
*/

import { formatDuration } from "../../../shared/exam-session";
import { SCORING_RULES } from "../../../shared/grading";
import type { ReviewResponse } from "../../../shared/types/mypage";
import { LinkButton } from "@/components/ui/Button";
import { Card, Notice, PageHeader } from "@/components/ui/Card";

/** getReview の返り値のうち、level が "summary" のもの */
export type ReviewSummaryData = Extract<ReviewResponse, { level: "summary" }>;

/**
 * 得点・正解数・かかった時間と、問題番号ごとの正誤を表示する。
 *
 * @param props.review getReview の返り値（level "summary"）
 */
export function ReviewSummary({ review }: { review: ReviewSummaryData }) {
  const { attempt, questions } = review;
  /*
    満点と合格ラインは、採点と同じ設定（shared/grading.ts の SCORING_RULES）から読みます。
    画面に「1000」「600」と直接書くと、配点を変えたときに採点とずれてしまうためです。
  */
  const rule = SCORING_RULES[attempt.mode];
  const points = attempt.score !== null && rule.kind === "points" ? { score: attempt.score, ...rule } : null;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader
        title={`結果：${attempt.title}`}
        description={`提出：${new Date(attempt.submittedAt).toLocaleString("ja-JP")}`}
      />

      {/* 得点（模擬試験は1000点換算。練習は score が null なので、正解数だけ） */}
      <Card as="section" className="mb-8" aria-labelledby="summary-score-title" data-testid="score">
        <h2 id="summary-score-title" className="mb-2 text-lg font-bold text-navy">
          得点
        </h2>
        {points ? (
          <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
            <p className="text-5xl font-bold tabular-nums">
              {points.score}
              <span className="text-xl font-normal"> / {points.maxScore}点</span>
            </p>
            {/* 合否は色だけでなく、◯／▲ の記号と文字で示す */}
            <p
              className={`rounded-md border-2 px-3 py-1 text-lg font-bold ${
                points.score >= points.passLine ? "border-ok bg-green-50 text-ok" : "border-ng bg-red-50 text-ng"
              }`}
            >
              {points.score >= points.passLine
                ? `◯ 合格ライン（${points.passLine}点）に到達しました`
                : `▲ 合格ライン（${points.passLine}点）まで、あと${points.passLine - points.score}点です`}
            </p>
          </div>
        ) : (
          <p className="text-5xl font-bold tabular-nums">
            {attempt.correctCount}
            <span className="text-xl font-normal"> / {attempt.total}問 正解</span>
          </p>
        )}
        {/* dl ＝ 「項目名（dt）と値（dd）」の組を並べるときの HTML の要素 */}
        <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-3">
          {points && (
            <div className="flex items-baseline gap-2">
              <dt className="text-sm text-sub">正解した問題</dt>
              <dd className="text-lg font-bold tabular-nums">
                {attempt.correctCount} / {attempt.total}問
              </dd>
            </div>
          )}
          <div className="flex items-baseline gap-2">
            <dt className="text-sm text-sub">かかった時間</dt>
            <dd className="text-lg font-bold tabular-nums">{formatDuration(attempt.durationSec)}</dd>
          </div>
        </dl>
        {points && (
          <p className="mt-3 text-sm text-sub">
            本番の試験は IRT（項目応答理論。問題ごとの難しさなどをもとに点数を出す方法）で採点されるため、この点数は目安です。
          </p>
        )}
      </Card>

      {/* 正誤一覧（解説がないので、押して移動するリンクにはしない） */}
      <section className="mb-8" aria-labelledby="summary-list-title">
        <h2 id="summary-list-title" className="mb-3 text-lg font-bold text-navy">
          正誤一覧
        </h2>
        <ol className="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-2" data-testid="summary-list">
          {questions.map((q) => (
            <li
              key={q.no}
              className={`flex flex-col items-center justify-center rounded-md border-2 bg-paper py-1.5 text-xs ${
                q.correct ? "border-ok text-ok" : "border-ng text-ng"
              }`}
            >
              <span className="font-bold text-ink">問{q.no}</span>
              <span className="text-sm font-bold leading-tight">
                <span aria-hidden="true">{q.correct ? "◯" : "×"}</span> {q.correct ? "正解" : "不正解"}
              </span>
              <span className="text-sub">解答：{q.chosen ?? "なし"}</span>
            </li>
          ))}
        </ol>
      </section>

      <Notice kind="info" className="mb-8" title="解説は有料会員になると見られます">
        <p className="mb-3 text-sm">有料セットの正解と解説は、有料会員の方だけが見られます。</p>
        <LinkButton href="/pricing" variant="secondary">
          料金プランを見る
        </LinkButton>
      </Notice>

      <div className="flex flex-wrap gap-3">
        <LinkButton href={`/sets/${attempt.setId}`}>もう一度解く</LinkButton>
        <LinkButton href="/mypage" variant="secondary">
          マイページへ
        </LinkButton>
      </div>
    </main>
  );
}
