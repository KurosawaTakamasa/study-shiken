"use client";
/*
  ================================================================
  ResultView：結果画面（得点・大問ごとの得点・分野ごとの得点・空欄ごとの正誤と解説）
  ================================================================
  AWS AI のアプリの結果画面（apps/aif/src/components/ResultView.tsx）の形にならい、得点のすぐ下に「次にやること」、
  その下に大問ごと・分野ごとの得点、いちばん下に問題ごとの解説を並べます。
  解説は1問ずつ開け閉めでき、最初は満点でなかった問題だけを開いておきます（長くなりすぎないように）。

  ここに届く正解・解説は、提出のあとにサーバー（サーバーアクション submitExam）が返したものです。
  結果はサーバーには残らず、この端末の localStorage にだけ残ります（ExamRunner が保存する）。
  "use client" にしているのは、解説の開け閉め（状態）を持つためです。
*/

import { useState } from "react";

import type { GradedSet } from "@study-shiken/joho1-core/grading";
import { questionLabels, type SetSection } from "@study-shiken/joho1-core/sets";
import { areaName } from "@study-shiken/joho1-core/topics";
import type { PublicQuestion } from "@study-shiken/joho1-core/types";

import { GradedDetail } from "@/components/GradedDetail";
import { LOCAL_NOTE } from "@/components/GuestRecordList";
import { QuestionView } from "@/components/question/QuestionView";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

/**
 * 点数のバー（数字は横の文字で読み上げられるので、バーは読み上げない）。
 *
 * @param props.earned 得点
 * @param props.points 満点
 */
function ScoreBar({ earned, points }: { earned: number; points: number }) {
  const pct = points === 0 ? 0 : Math.round((earned / points) * 100);
  return (
    <div aria-hidden="true" className="h-2.5 w-full overflow-hidden rounded-full bg-bg">
      <div className="h-full rounded-full bg-navy" style={{ width: `${pct}%` }} />
    </div>
  );
}

/**
 * 問題の ID → その問題の論点に関係する用語（slug と用語の名前だけ）。
 * 回のページ（サーバー）で作って渡します。ここで用語のデータ全体を読み込むと、解答の画面の JavaScript が重くなるためです。
 */
export type RelatedWordMap = Record<string, { slug: string; term: string }[]>;

/**
 * 結果画面。
 *
 * @param props.result 採点の結果
 * @param props.questions 出題した問題（問題文と空欄の種類を表示するため）
 * @param props.sections 回の区切り（問題の呼び名に使う）
 * @param props.onRestart 「もう一度解く」を押したとき
 * @param props.saved 端末に記録を残せたか（localStorage が使えないブラウザでは false）
 * @param props.relatedWords 問題ごとの関係する用語（解説の下に、用語のページへのリンクとして出す）
 */
export function ResultView({
  result,
  questions,
  sections,
  onRestart,
  saved,
  relatedWords = {},
}: {
  result: GradedSet;
  questions: PublicQuestion[];
  sections: SetSection[];
  onRestart: () => void;
  saved: boolean;
  relatedWords?: RelatedWordMap;
}) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(result.questions.filter((q) => q.earned < q.points).map((q) => q.id)));
  const byId = new Map(questions.map((q) => [q.id, q]));
  const labels = questionLabels(sections);
  const missed = result.questions.filter((q) => q.earned < q.points).length;

  /** 1問の解説を開く・閉じる */
  function toggle(id: string) {
    const next = new Set(open);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setOpen(next);
  }

  return (
    <div className="space-y-6" data-testid="result">
      <Card as="section" aria-labelledby="score-title">
        <h2 id="score-title" className="text-lg font-bold text-navy">
          結果
        </h2>
        <p className="mt-2">
          <span className="text-4xl font-bold tabular-nums text-navy" data-testid="score">
            {result.earned}
          </span>
          <span className="ml-2 text-sub">/ {result.points} 点</span>
        </p>
        {result.points !== 100 && (
          <p className="mt-2 text-sm text-sub">この回は {result.points} 点満点です（本番は 100 点満点）。</p>
        )}
      </Card>

      <Card as="section" aria-labelledby="next-title">
        <h2 id="next-title" className="mb-3 text-lg font-bold text-navy">
          次にやること
        </h2>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {missed > 0 && (
            <Button onClick={() => document.getElementById("expl-title")?.scrollIntoView({ behavior: "smooth" })}>
              満点でなかった{missed}問の解説を見る
            </Button>
          )}
          <Button variant="secondary" onClick={onRestart}>
            もう一度解く
          </Button>
          <LinkButton href="/record" variant="secondary">
            これまでの記録を見る
          </LinkButton>
        </div>
        <p className="mt-3 text-sm text-sub" data-testid="save-note">
          {saved ? LOCAL_NOTE : "このブラウザでは記録を保存できませんでした（プライベートブラウズなど）。結果はこの画面でだけ見られます。"}
        </p>
      </Card>

      <Card as="section" aria-labelledby="section-title">
        <h2 id="section-title" className="mb-3 text-lg font-bold text-navy">
          大問ごとの得点
        </h2>
        <ul className="space-y-3" data-testid="section-scores">
          {result.sections.map((s) => (
            <li key={s.title} className="text-sm">
              <div className="mb-1 flex flex-wrap justify-between gap-x-3">
                <span>{s.title}</span>
                <span className="tabular-nums">
                  <span className="font-bold">{s.earned}</span> / {s.points} 点
                </span>
              </div>
              <ScoreBar earned={s.earned} points={s.points} />
            </li>
          ))}
        </ul>
        <h3 className="mt-5 mb-2 font-bold text-navy">分野ごとの得点</h3>
        <ul className="space-y-3">
          {result.byArea.map((a) => (
            <li key={a.area} className="text-sm">
              <div className="mb-1 flex flex-wrap justify-between gap-x-3">
                <span>
                  ({a.area}) {areaName(a.area)}
                </span>
                <span className="tabular-nums">
                  <span className="font-bold">{a.earned}</span> / {a.points} 点
                </span>
              </div>
              <ScoreBar earned={a.earned} points={a.points} />
            </li>
          ))}
        </ul>
      </Card>

      <section aria-labelledby="expl-title">
        <h2 id="expl-title" className="mb-3 text-lg font-bold text-navy">
          解説
        </h2>
        <ol className="space-y-3">
          {result.questions.map((g) => {
            const q = byId.get(g.id);
            if (!q) return null;
            const isOpen = open.has(g.id);
            return (
              <li key={g.id}>
                <Card data-testid="result-question">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold">
                      {labels.get(g.id)}：{q.title}
                      <span className={`ml-2 tabular-nums ${g.earned === g.points ? "text-ok" : "text-ng"}`}>
                        {g.earned} / {g.points} 点
                      </span>
                    </p>
                    <Button variant="secondary" onClick={() => toggle(g.id)} aria-expanded={isOpen} aria-controls={`expl-${g.id}`}>
                      {isOpen ? "解説を閉じる" : "解説を見る"}
                    </Button>
                  </div>
                  <div id={`expl-${g.id}`} hidden={!isOpen} className="mt-3 space-y-4 text-sm">
                    {/* 空欄ごとの正誤・解説・関係する用語・出典（src/components/GradedDetail.tsx。1問ずつの画面と同じ部品） */}
                    <GradedDetail graded={g} question={q} relatedWords={relatedWords[g.id] ?? []}>
                      <details className="rounded-md border border-line p-3">
                        <summary className="min-h-11 cursor-pointer font-bold text-navy">問題文をもう一度見る</summary>
                        <div className="mt-3">
                          <QuestionView question={q} />
                        </div>
                      </details>
                    </GradedDetail>
                  </div>
                </Card>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
