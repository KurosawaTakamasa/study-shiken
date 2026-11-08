"use client";
/*
  ================================================================
  ResultScreen：結果画面の本体
  ================================================================
  docs/spec/03-features.md 2-3 の内容を表示します。

    - 得点（模擬試験は1000点換算と合格ライン、練習は正解数）と、IRT についての注記
    - かかった時間
    - 分野別の正答数・正答率
    - 問題番号ごとの正誤一覧（押すと、その問題の解説へ移動）
    - 全問の解説。「不正解の問題だけ」に絞り込める。「問題文を見る」で問題と解説を並べて表示

  ゲストの結果（/result/guest）と、ログインユーザーの結果（/result/<受験ID>）の両方で使います。
  どちらも、提出のときに受け取った結果（正解・解説を含む）を、そのタブの sessionStorage から読みます。
  ログインユーザーの結果がタブにない（別のタブで開いた等）ときは、サーバーに保存された記録
  （得点・正解数）だけを表示します（AttemptSummary）。解説をもう一度見る機能は M9 で作ります。

  "use client" にしているのは、sessionStorage を読むことと、絞り込み・開閉のボタンがあるためです。
*/

import Link from "next/link";
import { useMemo, useState } from "react";

import { formatDuration } from "../../../shared/exam-session";
import type { CategoryStat } from "../../../shared/grading";
import { ExplanationView } from "@/components/question/ExplanationView";
import { QuestionView } from "@/components/question/QuestionView";
import { loadAttemptResult, loadFontScale, loadGuestResult } from "@/lib/guest-storage";
import { useMounted } from "@/lib/use-mounted";
import { CATEGORY_LABELS, SUB_CATEGORY_LABELS } from "@/types/question";

import { AttemptSummary } from "./AttemptSummary";

/**
 * 結果画面。
 *
 * @param props.attemptId ログインユーザーの受験ID。省略したらゲストの結果を表示する
 */
export function ResultScreen({ attemptId }: { attemptId?: string }) {
  const mounted = useMounted();
  /*
    useMemo ＝ 計算した値を覚えておき、[] の中の値が変わったときだけ計算し直すフック。
    sessionStorage の JSON は大きい（問題本文と解説を含む）ので、描き直すたびに読み直さないようにしています。
  */
  const data = useMemo(
    () => (!mounted ? null : attemptId ? loadAttemptResult(attemptId) : loadGuestResult()),
    [mounted, attemptId],
  );
  const fontScale = useMemo(() => (mounted ? loadFontScale() : 100), [mounted]);
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [openQuestions, setOpenQuestions] = useState<Set<number>>(new Set()); // 「問題文を見る」を開いている問題番号

  if (!mounted) {
    return <p className="p-8 text-center text-sub">読み込んでいます…</p>;
  }
  if (!data && attemptId) {
    return <AttemptSummary attemptId={attemptId} />;
  }
  if (!data) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="mb-4">表示できる結果がありません。結果は、提出したタブを閉じると消えます。</p>
        <Link href="/mock" className="text-navy underline">
          セットの一覧へ
        </Link>
      </main>
    );
  }

  const { result, bodies, keys } = data;
  const shown = result.questions.filter((q) => !onlyWrong || !q.correct);

  /** 「問題文を見る」の開け閉め */
  const toggleQuestion = (no: number) =>
    setOpenQuestions((prev) => {
      const next = new Set(prev); // 前の Set を直接変えず、新しく作る（React が変化に気づけるように）
      if (next.has(no)) next.delete(no);
      else next.add(no);
      return next;
    });

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold text-navy">結果：{data.title}</h1>
      <p className="mb-6 text-sm text-sub">
        提出：{new Date(data.submittedAt).toLocaleString("ja-JP")}　かかった時間：{formatDuration(data.durationSec)}
      </p>

      {"late" in data && data.late === true && (
        // 締め切り（終了時刻＋猶予）を過ぎて届いた提出は、保存されていた解答で採点している（02-data-model.md 2-7）
        <p className="mb-4 rounded border border-accent bg-orange-50 px-3 py-2 text-sm" role="status">
          時間を過ぎて届いたため、保存されていた解答で採点しました。
        </p>
      )}
      {!attemptId && (
        <p className="mb-4 text-sm text-sub">
          この結果は保存されていません（このタブを閉じると消えます）。
          <Link href="/login" className="text-navy underline">
            ログインすると、結果を記録できます
          </Link>
          。
        </p>
      )}

      {/* 得点 */}
      <section className="mb-6 rounded-md border border-line bg-paper p-5" aria-label="得点" data-testid="score">
        {result.score !== null && result.maxScore !== null ? (
          <>
            <p className="text-3xl font-bold">
              {result.score}
              <span className="text-lg font-normal"> / {result.maxScore}点</span>
              <span className="ml-3 text-base font-normal text-sub">
                （{result.correctCount} / {result.total}問 正解）
              </span>
            </p>
            <p className={`mt-1 font-bold ${result.passed ? "text-ok" : "text-ng"}`}>
              {result.passed
                ? `○ 合格ライン（${result.passLine}点）に到達しました`
                : `合格ライン（${result.passLine}点）まで、あと${result.pointsToPass}点です`}
            </p>
            <p className="mt-2 text-xs text-sub">
              本番の試験は IRT（項目応答理論。問題ごとの難しさなどをもとに点数を出す方法）で採点されるため、この点数は目安です。
            </p>
          </>
        ) : (
          <p className="text-3xl font-bold">
            {result.correctCount}
            <span className="text-lg font-normal"> / {result.total}問 正解</span>
          </p>
        )}
      </section>

      {/* 分野別 */}
      <section className="mb-6 grid gap-4 sm:grid-cols-2">
        <StatTable title="分野別" stats={result.byCategory} label={(k) => CATEGORY_LABELS[k]} />
        <StatTable title="細かい分野別" stats={result.bySubCategory} label={(k) => SUB_CATEGORY_LABELS[k]} />
      </section>

      {/* 正誤一覧 */}
      <section className="mb-6" aria-labelledby="list-title">
        <h2 id="list-title" className="mb-2 text-lg font-bold">
          正誤一覧
        </h2>
        <ol className="flex flex-wrap gap-1.5">
          {result.questions.map((q) => (
            <li key={q.no}>
              {/* # で始まるリンク：同じページの中の、その問題の解説へ移動する */}
              <a
                href={`#q-${q.no}`}
                onClick={() => setOnlyWrong(false)} // 絞り込み中に正解の問題を押しても、移動先があるようにする
                className={`flex h-12 w-12 flex-col items-center justify-center rounded border-2 text-xs ${
                  q.correct ? "border-ok text-ok" : "border-ng text-ng"
                }`}
                aria-label={`問${q.no}、${q.correct ? "正解" : "不正解"}`}
              >
                <span className="font-bold text-ink">{q.no}</span>
                <span aria-hidden className="text-base leading-none">
                  {q.correct ? "○" : "×"}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </section>

      {/* 全問の解説 */}
      <section aria-labelledby="expl-title">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="expl-title" className="text-lg font-bold">
            解説
          </h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} />
            不正解の問題だけ表示する
          </label>
        </div>

        {shown.length === 0 && <p className="text-sub">不正解の問題はありません。全問正解です。</p>}

        {shown.map((q) => {
          const i = q.no - 1;
          const open = openQuestions.has(q.no);
          return (
            <article
              key={q.no}
              id={`q-${q.no}`}
              className="mb-6 scroll-mt-4 rounded-md border border-line bg-paper p-4 sm:p-5"
              data-testid={`expl-${q.no}`}
            >
              <header className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line pb-2">
                <span className="font-bold">問{q.no}</span>
                <span className={`font-bold ${q.correct ? "text-ok" : "text-ng"}`}>
                  {q.correct ? "○ 正解" : "× 不正解"}
                </span>
                <span className="text-sm">
                  あなたの解答：{q.chosen ?? "未解答"}　正解：{q.answer}
                </span>
                <button
                  type="button"
                  onClick={() => toggleQuestion(q.no)}
                  aria-expanded={open}
                  className="ml-auto rounded border border-line px-3 py-1 text-sm hover:border-navy"
                >
                  {open ? "問題文を閉じる" : "問題文を見る"}
                </button>
              </header>
              {/* 問題文を開いたときは、大きい画面では左に問題・右に解説を並べる */}
              <div className={open ? "grid gap-4 lg:grid-cols-2" : ""}>
                {open && (
                  <div className="min-w-0 border-line lg:border-r lg:pr-4">
                    <QuestionView question={bodies[i]} number={q.no} fontScale={fontScale} />
                  </div>
                )}
                <div className="min-w-0">
                  <ExplanationView questionKey={keys[i]} fontScale={fontScale} />
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={`/sets/${data.setId}`} className="rounded bg-navy px-4 py-2 font-bold text-white hover:bg-navy2">
          もう一度解く
        </Link>
        {/* 解いたモード（模擬試験か練習か）の一覧へ戻る */}
        <Link
          href={data.result.mode === "practice" ? "/practice" : "/mock"}
          className="rounded border border-line bg-white px-4 py-2 hover:border-navy"
        >
          {data.result.mode === "practice" ? "練習" : "模擬試験"}の一覧へ
        </Link>
      </div>
    </main>
  );
}

/**
 * 分野別の正答数・正答率の表。
 *
 * @param props.title 表の見出し
 * @param props.stats 分野ごとの集計（shared/grading.ts の tally の結果）
 * @param props.label 分野のキーから、表示する日本語を返す関数
 */
function StatTable<K extends string>({
  title,
  stats,
  label,
}: {
  title: string;
  stats: CategoryStat<K>[];
  label: (key: K) => string;
}) {
  return (
    <div className="rounded-md border border-line bg-paper p-4">
      <h2 className="mb-2 font-bold">{title}</h2>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-sub">
            <th className="py-1 font-normal">分野</th>
            <th className="py-1 text-right font-normal">正解 / 問題数</th>
            <th className="py-1 text-right font-normal">正答率</th>
          </tr>
        </thead>
        <tbody>
          {stats.map((s) => (
            <tr key={s.key} className="border-b border-line last:border-0">
              <td className="py-1">{label(s.key)}</td>
              <td className="py-1 text-right tabular-nums">
                {s.correct} / {s.total}
              </td>
              <td className="py-1 text-right tabular-nums">{Math.round(s.rate * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
