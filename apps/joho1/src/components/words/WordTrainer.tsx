"use client";
/*
  ================================================================
  WordTrainer：用語を覚える画面（カード／4択。/words/cards と /words/quiz）
  ================================================================
  流れ：はじめの画面（範囲を選ぶ・今日の数を見る）→ 1枚ずつ解く → まとめ。
    カード … 表に用語。めくる（ボタンを押す）と意味と例。「覚えた」「まだ」を自分で選ぶ
    4択   … 意味から用語を選ぶ／用語から意味を選ぶ。正解なら「覚えた」、まちがいなら「まだ」として記録する
  どちらも、答えは packages/joho1-core/src/word-review.ts の決まり（1日・3日・7日の間隔）で、次に出す日を決めます。
  「まだ」の用語は、同じ回の少しあとにもう一度出します（requeue）。

  ■ スマホで使いやすく
    1画面に1枚だけ出し、ボタンは大きく（高さ 56px 以上）、親指で押しやすい画面の下のほうに置きます。

  ■ 記録は端末の中だけ
    覚え具合は localStorage にだけ残します（src/lib/use-word-progress.ts）。画面にもそう書きます。

  ■ useSearchParams
    URL の「?」のあと（例：?topic=P01・?area=3）を読むフック。論点のページから「この論点の用語を覚える」で来たときに、
    範囲をその論点にしておくために使います。ビルドのときには URL が決まらないので、
    このフックを使う部品は <Suspense> の中に置きます（ページの側。node_modules/next/dist/docs の use-search-params.md）。
*/

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { AREAS, findTopic, topicName } from "@study-shiken/joho1-core/topics";
import { buildQuestion, makeRng, type QuizMode, type QuizQuestion, type Rng } from "@study-shiken/joho1-core/word-quiz";
import { buildQueue, localToday, MAX_LEVEL, requeue, summarizeProgress } from "@study-shiken/joho1-core/word-review";
import { useLeaveGuard } from "@study-shiken/ui/leave-guard";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { recordWordReview, useWordProgress } from "@/lib/use-word-progress";
import type { StudyWord } from "@/lib/words-view";

/** 1回に出す新しい用語の数（多すぎると覚えきれないので、少なめ） */
const NEW_PER_SESSION = 10;
/** 1回に出す用語の数の上限（復習も含む） */
const MAX_PER_SESSION = 20;

/** 端末の中だけに残すことの説明（はじめの画面とまとめに出す） */
export const WORD_LOCAL_NOTE = "覚えた記録は、この端末のブラウザの中だけに残ります（サーバーには送りません）。ブラウザのデータを消すと、記録も消えます。";

/** 範囲（すべて・分野・論点） */
type Scope = { kind: "all" } | { kind: "area"; area: number } | { kind: "topic"; topic: string };

/** 4択の形の選び方（交互＝1問ごとに入れかえる） */
type QuizPick = QuizMode | "mix";

/** 1回分の状態 */
type Session = {
  /** 残りの順番（先頭が今の用語） */
  queue: string[];
  /** 答えた数・覚えた数・まだの数 */
  done: number;
  know: number;
  again: number;
  /** 4択のとき、今の問題 */
  question: QuizQuestion | null;
  /** 4択のとき、選んだ選択肢（まだなら null） */
  chosen: number | null;
  /** カードのとき、めくったか */
  flipped: boolean;
  /** 記録を残せなかったことがあるか */
  saveFailed: boolean;
};

/**
 * URL の「?」のあとから範囲を決める。
 *
 * @param topic ?topic= の値
 * @param area ?area= の値
 * @returns 範囲（知らない値ならすべて）
 */
function scopeFromParams(topic: string | null, area: string | null): Scope {
  if (topic && findTopic(topic)) return { kind: "topic", topic };
  const n = Number(area);
  if (AREAS.some((a) => a.id === n)) return { kind: "area", area: n };
  return { kind: "all" };
}

/**
 * 範囲の名前（画面の見出し）。
 *
 * @param s 範囲
 * @returns 名前
 */
function scopeName(s: Scope): string {
  if (s.kind === "topic") return `${s.topic} ${topicName(s.topic)}`;
  if (s.kind === "area") return `(${s.area}) ${AREAS.find((a) => a.id === s.area)?.name ?? ""}`;
  return "すべての用語";
}

/**
 * 用語を覚える画面。
 *
 * @param props.words すべての用語（重要度の順。覚える画面に要る項目だけ）
 * @param props.mode "cards"（カード）か "quiz"（4択）
 */
export function WordTrainer({ words, mode }: { words: StudyWord[]; mode: "cards" | "quiz" }) {
  const params = useSearchParams();
  const [scope, setScope] = useState<Scope>(() => scopeFromParams(params.get("topic"), params.get("area")));
  const [quizPick, setQuizPick] = useState<QuizPick>("meaning-to-term");
  const [session, setSession] = useState<Session | null>(null);
  const [rng, setRng] = useState<Rng | null>(null);
  const { progress, ready } = useWordProgress();

  /*
    覚えている途中は、「途中です」の印を立てる（packages/ui/src/leave-guard.ts。2026-11-30）。
    スマホで上へ引っぱって更新したときは、画面の中の確認ダイアログにこの文を出し、ブラウザの再読み込みでは確認を出します。
    1枚ごとの記録は localStorage に残っていて消えませんが、今回の回の数と並び（画面の中だけに持つ値）は消えるため、先に知らせます。
  */
  useLeaveGuard(session !== null && session.queue.length > 0, "覚えた記録は、答えるたびにこの端末に残しています。読み込み直すと、今回の数（答えた数・覚えた数）と残りの用語の並びが消えて、はじめの画面に戻ります。");

  const bySlug = useMemo(() => new Map(words.map((w) => [w.slug, w])), [words]);
  // 範囲に入る用語（重要度の順のまま）
  const inScope = useMemo(
    () =>
      words.filter((w) => {
        if (scope.kind === "topic") return w.topics.includes(scope.topic);
        if (scope.kind === "area") return findTopic(w.topics[0] ?? "")?.area === scope.area;
        return true;
      }),
    [words, scope],
  );
  const order = useMemo(() => inScope.map((w) => w.slug), [inScope]);
  const today = localToday();
  const summary = summarizeProgress(order, progress, today);

  /**
   * 4択の問題を作る（形が「交互」なら、答えた数で入れかえる）。
   *
   * @param slug 正解の用語
   * @param done 今までに答えた数
   * @param r 乱数の関数
   */
  function makeQuestion(slug: string, done: number, r: Rng): QuizQuestion | null {
    const w = bySlug.get(slug);
    if (!w) return null;
    const m: QuizMode = quizPick === "mix" ? (done % 2 === 0 ? "meaning-to-term" : "term-to-meaning") : quizPick;
    // 誤答の選択肢は、すべての用語から選ぶ（範囲が1つの論点だけだと、選択肢が足りなくなるため）
    return buildQuestion(w, words, m, r);
  }

  /**
   * 1回分を始める。
   *
   * @param all true なら、時期の来ていない用語も含めて、覚え具合の低い順に出す（今日の分が終わったあとの「もっと練習する」）
   */
  function start(all = false) {
    const queue = all
      ? [...order].sort((a, b) => (progress[a]?.level ?? -1) - (progress[b]?.level ?? -1)).slice(0, MAX_PER_SESSION)
      : buildQueue(order, progress, today, { newLimit: NEW_PER_SESSION, max: MAX_PER_SESSION });
    if (queue.length === 0) return;
    // 乱数は、押したときに作る（画面を描くたびに変わらないように。種は今の時刻）
    const r = makeRng(Date.now());
    setRng(() => r);
    setSession({
      queue,
      done: 0,
      know: 0,
      again: 0,
      question: mode === "quiz" ? makeQuestion(queue[0], 0, r) : null,
      chosen: null,
      flipped: false,
      saveFailed: false,
    });
    window.scrollTo({ top: 0 });
  }

  /**
   * 今の用語の答えを記録して、次へ進む。
   *
   * @param result 覚えた／まだ
   */
  function answer(result: "know" | "again") {
    if (!session || !rng) return;
    const [current, ...rest] = session.queue;
    const saved = recordWordReview(current, result);
    const queue = result === "again" ? requeue(rest, current) : rest;
    const done = session.done + 1;
    setSession({
      queue,
      done,
      know: session.know + (result === "know" ? 1 : 0),
      again: session.again + (result === "again" ? 1 : 0),
      question: mode === "quiz" && queue.length > 0 ? makeQuestion(queue[0], done, rng) : null,
      chosen: null,
      flipped: false,
      saveFailed: session.saveFailed || !saved,
    });
  }

  // ---------- はじめの画面 ----------
  if (!session) {
    return (
      <div className="space-y-5" data-testid="trainer-setup">
        <Card>
          <h2 className="section-title">範囲を選ぶ</h2>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="範囲">
            {[{ kind: "all" } as Scope, ...AREAS.map((a) => ({ kind: "area", area: a.id }) as Scope)].map((s) => {
              const on = JSON.stringify(s) === JSON.stringify(scope);
              return (
                <Button key={scopeName(s)} variant={on ? "primary" : "secondary"} aria-pressed={on} onClick={() => setScope(s)}>
                  {s.kind === "all" ? "すべて" : `分野(${s.kind === "area" ? s.area : ""})`}
                </Button>
              );
            })}
          </div>
          <p className="mt-3 font-bold" data-testid="scope-name">
            {scopeName(scope)}（{inScope.length}語）
          </p>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center" data-testid="progress-summary">
            {[
              ["今日の復習", ready ? summary.due : "…"],
              ["覚えた", ready ? summary.learned : "…"],
              ["まだ見ていない", ready ? summary.fresh : "…"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-md border border-line bg-bg p-2">
                <dt className="text-xs text-sub">{label}</dt>
                <dd className="text-2xl font-bold tabular-nums text-navy">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-sub">
            「覚えた」と答えた用語は、1日後・3日後・7日後と間をあけてもう一度出ます。「まだ」の用語は、すぐにまた出ます。
          </p>
        </Card>

        {mode === "quiz" && (
          <Card>
            <h2 className="section-title">4択の形</h2>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="4択の形">
              {(
                [
                  ["meaning-to-term", "意味から用語を選ぶ"],
                  ["term-to-meaning", "用語から意味を選ぶ"],
                  ["mix", "交互に"],
                ] as const
              ).map(([v, label]) => (
                <Button key={v} variant={quizPick === v ? "primary" : "secondary"} aria-pressed={quizPick === v} onClick={() => setQuizPick(v)}>
                  {label}
                </Button>
              ))}
            </div>
          </Card>
        )}

        <div className="flex flex-col gap-3">
          <Button size="lg" className="min-h-14 w-full" onClick={() => start()} disabled={!ready || summary.due + summary.fresh === 0}>
            {mode === "cards" ? "カードで覚える" : "4択で確かめる"}（今日の分）
          </Button>
          {ready && summary.due + summary.fresh === 0 && (
            <>
              <p className="text-sm" data-testid="all-done">
                この範囲の今日の分は終わりました。次の復習の日にまた出ます。
              </p>
              <Button variant="secondary" size="lg" className="min-h-14 w-full" onClick={() => start(true)}>
                もっと練習する（覚え具合の低い順）
              </Button>
            </>
          )}
        </div>
        <p className="text-sm text-sub" data-testid="word-local-note">
          {WORD_LOCAL_NOTE}
        </p>
      </div>
    );
  }

  // ---------- まとめ ----------
  if (session.queue.length === 0) {
    return (
      // data-focus-screen ＝ 結果の画面の印（暗い表示と下のタブバーを使わない。packages/ui/src/mobile.css）
      <Card data-testid="trainer-done" data-focus-screen>
        <h2 className="section-title">おつかれさまでした</h2>
        <p className="mt-2">
          {session.done}回答えました。覚えた <span className="font-bold tabular-nums">{session.know}</span>、まだ{" "}
          <span className="font-bold tabular-nums">{session.again}</span>。
        </p>
        <p className="mt-2 text-sm text-sub">{session.saveFailed ? "このブラウザでは記録を残せませんでした（プライベートブラウズなど）。" : WORD_LOCAL_NOTE}</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Button size="lg" className="min-h-14" onClick={() => setSession(null)}>
            はじめの画面へ
          </Button>
          <Link href="/words" className="inline-flex min-h-14 items-center justify-center font-bold text-navy underline underline-offset-4">
            用語の一覧を見る
          </Link>
        </div>
      </Card>
    );
  }

  // ---------- 1枚ずつ ----------
  const current = bySlug.get(session.queue[0]);
  if (!current) return null;
  const remaining = session.queue.length;
  const level = progress[current.slug]?.level;

  return (
    // data-focus-screen ＝ 問題を解いている画面の印。この画面では、暗い表示と下のタブバーを使わない（本番に近い白い画面で集中できるように。packages/ui/src/mobile.css）
    <div className="space-y-4" data-testid="trainer-session" data-focus-screen>
      <div className="flex items-center justify-between text-sm text-sub">
        <span data-testid="trainer-count">
          答えた数 {session.done}・残り {remaining}
        </span>
        <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => setSession(null)}>
          やめる
        </button>
      </div>

      {mode === "cards" ? (
        <Card data-testid="word-card" className="flex min-h-72 flex-col">
          <p className="text-xs text-sub">
            {current.topics[0]} {topicName(current.topics[0] ?? "")}
            {level !== undefined && <span className="ml-2">（覚え具合 {Math.min(level, MAX_LEVEL)} / {MAX_LEVEL}）</span>}
          </p>
          <p className="mt-6 text-center text-3xl font-bold break-words text-navy" data-testid="card-term">
            {current.term}
          </p>
          <p className="mt-1 text-center text-sm text-sub">{current.reading}{current.en ? `／${current.en}` : ""}</p>
          {/* aria-live ＝ めくって出た意味を、読み上げソフトにも伝える */}
          <div aria-live="polite" className="mt-6 flex-1">
            {session.flipped && (
              <div className="space-y-3 border-t border-line pt-4" data-testid="card-back">
                <p className="text-lg">{current.meaning}</p>
                <p className="text-sm">
                  <span className="font-bold">例：</span>
                  {current.example}
                </p>
                {current.pitfall && (
                  <p className="text-sm">
                    <span className="font-bold">まちがえやすい点：</span>
                    {current.pitfall}
                  </p>
                )}
                <Link href={`/words/${current.slug}`} className="text-sm text-navy underline underline-offset-4">
                  この用語のくわしい説明
                </Link>
              </div>
            )}
          </div>
        </Card>
      ) : (
        session.question && <QuizCard question={session.question} chosen={session.chosen} onChoose={(i) => setSession({ ...session, chosen: i })} />
      )}

      {/* 答えのボタン（画面の下のほう。大きく） */}
      {mode === "cards" ? (
        session.flipped ? (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" size="lg" className="min-h-14" onClick={() => answer("again")}>
              まだ
            </Button>
            <Button size="lg" className="min-h-14" onClick={() => answer("know")}>
              覚えた
            </Button>
          </div>
        ) : (
          <Button size="lg" className="min-h-14 w-full" onClick={() => setSession({ ...session, flipped: true })}>
            めくって意味を見る
          </Button>
        )
      ) : (
        session.chosen !== null &&
        session.question && (
          <Button size="lg" className="min-h-14 w-full" onClick={() => answer(session.chosen === session.question!.answerIndex ? "know" : "again")}>
            次へ
          </Button>
        )
      )}
    </div>
  );
}

/**
 * 4択の1問（問いと4つの選択肢。選んだあとは、正解・まちがいを色と文字で示す）。
 *
 * @param props.question 問題
 * @param props.chosen 選んだ選択肢の位置（まだなら null）
 * @param props.onChoose 選んだとき
 */
function QuizCard({ question, chosen, onChoose }: { question: QuizQuestion; chosen: number | null; onChoose: (i: number) => void }) {
  const answered = chosen !== null;
  const correct = chosen === question.answerIndex;
  const ask = question.mode === "meaning-to-term" ? "この意味の用語はどれ？" : "この用語の意味はどれ？";
  return (
    <Card data-testid="quiz-card">
      <p className="text-sm font-bold text-sub">{ask}</p>
      <p className={`mt-3 font-bold text-navy ${question.mode === "term-to-meaning" ? "text-center text-3xl" : "text-lg"}`} data-testid="quiz-prompt">
        {question.prompt}
      </p>
      <ol className="mt-4 space-y-2" aria-label="選択肢">
        {question.choices.map((c, i) => {
          const isAnswer = i === question.answerIndex;
          const isChosen = i === chosen;
          // 選んだあとの色：正解は緑の枠、選んだまちがいは赤の枠（色だけでなく「正解」「あなたの答え」の文字でも示す）
          const tone = !answered ? "border-line hover:border-navy" : isAnswer ? "border-ok bg-[#eef8f2]" : isChosen ? "border-ng bg-[#fbefee]" : "border-line opacity-70";
          return (
            <li key={c.slug}>
              <button
                type="button"
                className={`flex min-h-14 w-full items-start gap-3 rounded-md border-2 bg-paper px-3 py-3 text-left ${tone}`}
                disabled={answered}
                aria-pressed={isChosen}
                onClick={() => onChoose(i)}
                data-testid="quiz-choice"
              >
                <span className="font-bold tabular-nums text-navy">{"①②③④"[i]}</span>
                <span className="min-w-0 flex-1 break-words">{c.text}</span>
                {answered && isAnswer && <span className="shrink-0 text-sm font-bold text-ok">正解</span>}
                {answered && isChosen && !isAnswer && <span className="shrink-0 text-sm font-bold text-ng">あなたの答え</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <div aria-live="polite">
        {answered && (
          <p className={`mt-3 font-bold ${correct ? "text-ok" : "text-ng"}`} data-testid="quiz-feedback">
            {correct ? "◯ 正解です" : "× まちがいです。この用語は、もう少しあとでもう一度出ます。"}
            <Link href={`/words/${question.slug}`} className="ml-2 text-sm font-normal text-navy underline underline-offset-4">
              くわしい説明
            </Link>
          </p>
        )}
      </div>
    </Card>
  );
}
