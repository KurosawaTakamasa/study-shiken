"use client";
/*
  ================================================================
  WordStudy：用語を覚える画面（カード／4択クイズ）
  ================================================================
  /words/cards（カード）と /words/quiz（4択クイズ）で使う部品です。
    カード … 表に用語。押すとめくれて意味が出る。「覚えた」か「まだ」を押す
    クイズ … 意味から用語、または用語から意味を、4つから選ぶ
  どちらも「間をあけてくり返す」決まり（packages/bio-core/src/spaced.ts）で出す順番を決め、
  覚えていない用語は同じ回のうちに少しあとでもう一度出し、覚えた用語は次の日以降に回します。

  ■ "use client" にしている理由
    めくる・選ぶといった操作に合わせて画面を変える（状態〈useState ＝ 部品が覚えておく値〉を持つ）のと、
    記録をこの端末の localStorage に読み書きするためです。localStorage はブラウザにしかないので、
    読むのは画面が出たあと（useEffect ＝ 画面を描いたあとに動かす処理）にします。
    サーバーで HTML を作るときに読もうとすると、サーバーには localStorage がないのでエラーになるためです。

  ■ 章の選び方
    URL の ?ch=3 のように章を指定できます（章の用語の一覧のページの「カードで覚える」から来たとき）。
    URL の値は画面が出たあとに読み、1〜6 でなければ「すべての章」にします（URL はだれでも書き換えられるため）。

  ■ スマホで使いやすく
    1画面に1枚のカード（1問）だけを出し、ボタンは大きく（高さ 56px 以上）、指で押しやすくしています。
*/

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { buildQueue, DAY_MS, nextQueue, review, summarize, type Progress } from "@study-shiken/bio-core/spaced";
import { buildQuizItem, type QuizDirection, type QuizItem } from "@study-shiken/bio-core/word-quiz";
import { useLeaveGuard } from "@study-shiken/ui/leave-guard";

import { Button, LinkButton } from "@/components/ui/Button";
import { readProgress, writeProgress } from "@/lib/word-progress";
import type { StudyTerm } from "@/lib/words";

/** 覚え方 */
export type StudyMode = "cards" | "quiz";

/** クイズの向きの選び方（「まぜる」は1問ごとにどちらかを選ぶ） */
type DirectionChoice = QuizDirection | "mix";

/** 章の選び方（"all" ＝ すべての章） */
type ChapterChoice = "all" | number;

/** 画面の段階：選ぶ → 解く → 終わり */
type Phase = "setup" | "run" | "done";

/** 大きなボタンの見た目（スマホで押しやすい高さ） */
const BIG = "min-h-14 w-full rounded-lg border-2 px-4 py-3 text-base font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 今の時刻（ミリ秒）。ボタンを押したとき（イベントの処理）と、画面が出たあとだけに呼ぶ。
 * React の決まりで、画面を描く途中に「呼ぶたびに値が変わる関数」を呼ばないようにするため、名前をつけて分けています。
 */
const currentTime = () => Date.now();

/**
 * 次に出す時刻を「あと○日」の文にする。
 *
 * @param due 次に出す時刻（ミリ秒）
 * @param now 今の時刻（ミリ秒）
 */
function untilText(due: number, now: number): string {
  const days = Math.ceil((due - now) / DAY_MS);
  return days <= 1 ? "明日" : `${days}日後`;
}

/**
 * 用語を覚える画面。
 *
 * @param props.mode カードかクイズか
 * @param props.terms すべての用語（クイズの誤答は、選んだ章の外の用語からも選ぶため、すべてを渡す）
 * @param props.chapters 章の番号と名前
 */
export function WordStudy({ mode, terms, chapters }: { mode: StudyMode; terms: StudyTerm[]; chapters: { id: number; name: string }[] }) {
  const [chapter, setChapter] = useState<ChapterChoice>("all");
  const [direction, setDirection] = useState<DirectionChoice>("meaning-to-term");
  const [progress, setProgress] = useState<Progress>({});
  /** 記録を読み終えたか（読む前に「今日の分」の数を出すと、0 と出てしまうため） */
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [phase, setPhase] = useState<Phase>("setup");
  const [queue, setQueue] = useState<string[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [item, setItem] = useState<QuizItem | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [stats, setStats] = useState({ knew: 0, notYet: 0 });
  const [now, setNow] = useState(0);

  /*
    覚えている途中は、「途中です」の印を立てる（packages/ui/src/leave-guard.ts。2026-11-30）。
    スマホで上へ引っぱって更新したときは、画面の中の確認ダイアログにこの文を出し、ブラウザの再読み込みでは確認を出します。
    1枚ごとの記録は localStorage に残っていて消えませんが、今回の回の数と並び（画面の中だけに持つ値）は消えるため、先に知らせます。
  */
  useLeaveGuard(phase === "run", "覚えた記録は、答えるたびにこの端末に残しています。読み込み直すと、今回の数（答えた数・覚えた数）と残りの用語の並びが消えて、はじめの画面に戻ります。");

  const bySlug = useMemo(() => new Map(terms.map((t) => [t.slug, t])), [terms]);
  const targets = useMemo(() => terms.filter((t) => chapter === "all" || t.field === chapter).map((t) => t.slug), [terms, chapter]);

  // 画面が出たあとに1回だけ：URL の章の指定と、この端末の記録を読む
  useEffect(() => {
    const ch = Number(new URLSearchParams(window.location.search).get("ch"));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- ブラウザにしかない値（URL・localStorage）を、画面が出たあとに1回だけ読むため
    if (chapters.some((c) => c.id === ch)) setChapter(ch);
    setProgress(readProgress(new Set(terms.map((t) => t.slug))));
    setNow(currentTime());
    setLoaded(true);
  }, [chapters, terms]);

  const summary = summarize(targets, progress, now);
  const todayCount = loaded ? buildQueue(targets, progress, now).length : 0;

  /**
   * クイズ1問を作る（「まぜる」なら向きを毎回くじで決める）。
   *
   * @param slug 答えの用語
   */
  function makeItem(slug: string): QuizItem | null {
    const t = bySlug.get(slug);
    if (!t) return null;
    const dir: QuizDirection = direction === "mix" ? (Math.random() < 0.5 ? "meaning-to-term" : "term-to-meaning") : direction;
    return buildQuizItem(t, terms, dir);
  }

  /**
   * 回を始める。
   *
   * @param ahead 時期がまだの用語も先取りで出すか
   */
  function start(ahead: boolean) {
    const t = currentTime();
    const q = buildQueue(targets, progress, t, undefined, ahead);
    setNow(t);
    setQueue(q);
    setStats({ knew: 0, notYet: 0 });
    setFlipped(false);
    setPicked(null);
    setItem(mode === "quiz" && q[0] ? makeItem(q[0]) : null);
    setPhase(q.length > 0 ? "run" : "done");
  }

  /**
   * 今の用語の記録をつけて保存する。
   *
   * @param slug 用語
   * @param knew 覚えていたか
   */
  function record(slug: string, knew: boolean) {
    const next = { ...progress, [slug]: review(progress[slug], knew, currentTime()) };
    setProgress(next);
    if (!writeProgress(next)) setSaveFailed(true);
    setStats((s) => (knew ? { ...s, knew: s.knew + 1 } : { ...s, notYet: s.notYet + 1 }));
  }

  /**
   * 次の用語へ進む（覚えていなければ、少しあとにもう一度出す）。
   *
   * @param knew 覚えていたか
   */
  function advance(knew: boolean) {
    const rest = nextQueue(queue, knew);
    setQueue(rest);
    setFlipped(false);
    setPicked(null);
    if (rest.length === 0) {
      setNow(currentTime());
      setPhase("done");
      setItem(null);
    } else if (mode === "quiz") {
      setItem(makeItem(rest[0]));
    }
  }

  /** カードで「覚えた／まだ」を押したとき */
  function answerCard(knew: boolean) {
    record(queue[0], knew);
    advance(knew);
  }

  /** クイズで選択肢を選んだとき（記録はすぐにつける。途中で画面を閉じても残るように） */
  function choose(i: number) {
    if (!item || picked !== null) return;
    setPicked(i);
    record(item.slug, i === item.answer);
  }

  const current = queue[0] ? bySlug.get(queue[0]) : undefined;
  const chapterLabel = chapter === "all" ? "すべての章" : `第${chapter}章 ${chapters.find((c) => c.id === chapter)?.name ?? ""}`;

  return (
    // data-focus-screen ＝ 用語を覚えている途中と、その結果の画面の印（章を選ぶ画面では付けない）。
    // 付けている間は、暗い表示と下のタブバーを使わない（packages/ui/src/mobile.css）
    // data-dark-ok ＝ 模試ではない練習の画面なので、暗い表示は選べる印（タブバーは出さないまま。2026-12-07 開発者の依頼）
    <div className="mx-auto w-full max-w-xl" data-testid="word-study" data-focus-screen={phase === "setup" ? undefined : ""} data-dark-ok>
      {phase === "setup" && (
        <section aria-labelledby="study-setup" className="space-y-5 rounded-md border border-line bg-paper p-4 sm:p-6">
          <h2 id="study-setup" className="section-title">
            覚える章を選ぶ
          </h2>
          {/* 章を選ぶボタン（今選んでいる章には aria-pressed ＝ 「押されている」印を付ける） */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="章">
            {[{ id: "all" as const, name: "すべての章" }, ...chapters].map((c) => {
              const on = chapter === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setChapter(c.id)}
                  className={`min-h-12 rounded-md border-2 px-2 py-2 text-sm font-bold ${on ? "border-sel bg-[#e8f0fd] text-sel" : "border-line bg-white text-ink"}`}
                >
                  {c.id === "all" ? c.name : `第${c.id}章 ${c.name}`}
                </button>
              );
            })}
          </div>

          {mode === "quiz" && (
            <fieldset>
              <legend className="mb-2 font-bold text-navy">出し方</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    ["meaning-to-term", "意味 → 用語"],
                    ["term-to-meaning", "用語 → 意味"],
                    ["mix", "まぜる"],
                  ] as const
                ).map(([v, label]) => (
                  <label key={v} className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-md border-2 px-3 ${direction === v ? "border-sel bg-[#e8f0fd]" : "border-line bg-white"}`}>
                    <input type="radio" name="direction" value={v} checked={direction === v} onChange={() => setDirection(v)} className="size-5" />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="rounded-md bg-bg p-3 text-sm" data-testid="study-summary" aria-live="polite">
            <p className="font-bold">{chapterLabel}（{summary.total}語）</p>
            {loaded ? (
              <p className="mt-1">
                覚えた {summary.mastered}語・練習中 {summary.learning}語・まだ見ていない {summary.unseen}語。今日の分は {todayCount}語です。
              </p>
            ) : (
              <p className="mt-1">記録を読んでいます…</p>
            )}
          </div>

          <Button size="lg" className="w-full" onClick={() => start(todayCount === 0)} disabled={!loaded}>
            {todayCount > 0 ? (mode === "cards" ? "カードを始める" : "クイズを始める") : "先取りで復習する"}
          </Button>
          <p className="text-xs text-sub">
            1回に最大10語です。覚えていない用語は同じ回のうちにもう一度、覚えた用語は1日後・3日後・7日後…と間をあけて出します。
            記録は、この端末（ブラウザ）の中にだけ保存されます。
          </p>
        </section>
      )}

      {phase === "run" && current && (
        <section aria-label={mode === "cards" ? "カード" : "クイズ"} className="space-y-4">
          <p className="flex justify-between text-sm text-sub" data-testid="study-remaining">
            <span>{chapterLabel}</span>
            <span>残り {queue.length}枚</span>
          </p>

          {mode === "cards" ? (
            <>
              {/*
                カード。押すとめくれる（表 ⇔ 裏）。aria-pressed で「めくった状態か」を読み上げソフトに伝える。
                裏には、意味と読みと、用語のページへのリンク（くわしく読みたいとき）を出す。
              */}
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                aria-pressed={flipped}
                data-testid="word-card"
                className="flex min-h-64 w-full flex-col items-center justify-center rounded-xl border-2 border-navy/30 bg-paper p-6 text-center shadow-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
              >
                {flipped ? (
                  <>
                    <span className="text-sm text-sub">
                      {current.term}（{current.reading}）
                    </span>
                    <span className="mt-3 text-lg leading-relaxed" data-testid="card-back">
                      {current.meaning}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-3xl font-bold break-all text-navy" data-testid="card-front">
                      {current.term}
                    </span>
                    <span className="mt-4 text-sm text-sub">押すと意味が出ます</span>
                  </>
                )}
              </button>
              {flipped ? (
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => answerCard(false)} className={`${BIG} border-ng bg-white text-ng`}>
                    まだ
                  </button>
                  <button type="button" onClick={() => answerCard(true)} className={`${BIG} border-ok bg-ok text-white`}>
                    覚えた
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setFlipped(true)} className={`${BIG} border-navy bg-navy text-white`}>
                  めくる
                </button>
              )}
              {flipped && (
                <p className="text-center text-sm">
                  <Link href={`/words/${current.slug}`} className="text-navy underline underline-offset-4 hover:no-underline">
                    「{current.term}」をくわしく読む
                  </Link>
                </p>
              )}
            </>
          ) : (
            item && (
              <>
                <div className="rounded-xl border-2 border-navy/30 bg-paper p-5" data-testid="quiz-prompt">
                  <p className="text-sm text-sub">{item.direction === "meaning-to-term" ? "この意味の用語は？" : "この用語の意味は？"}</p>
                  <p className={`mt-2 leading-relaxed ${item.direction === "term-to-meaning" ? "text-2xl font-bold text-navy" : "text-lg"}`}>{item.prompt}</p>
                </div>
                <ul className="space-y-2" aria-label="選択肢">
                  {item.choices.map((c, i) => {
                    const state = picked === null ? "" : i === item.answer ? "border-ok bg-[#e6f4ec]" : i === picked ? "border-ng bg-[#fbeaea]" : "border-line bg-white opacity-70";
                    return (
                      <li key={c.slug}>
                        <button
                          type="button"
                          onClick={() => choose(i)}
                          disabled={picked !== null}
                          data-testid="quiz-choice"
                          className={`${BIG} text-left font-normal ${state || "border-line bg-white hover:border-sel"} disabled:cursor-default`}
                        >
                          {c.text}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {/* aria-live ＝ ここの文が変わったら、読み上げソフトが読み上げる（正解かどうかを、目で見なくても分かるように） */}
                <div aria-live="polite">
                  {picked !== null && (
                    <div className="space-y-3 rounded-md border border-line bg-paper p-4" data-testid="quiz-feedback">
                      <p className={`font-bold ${picked === item.answer ? "text-ok" : "text-ng"}`}>
                        {picked === item.answer ? "正解" : `不正解：正しくは「${item.choices[item.answer].text}」`}
                      </p>
                      <p className="text-sm">
                        <span className="font-bold">{current.term}</span>（{current.reading}）：{current.meaning}
                      </p>
                      <p className="text-sm">
                        <Link href={`/words/${current.slug}`} className="text-navy underline underline-offset-4 hover:no-underline">
                          「{current.term}」をくわしく読む
                        </Link>
                      </p>
                      <button type="button" onClick={() => advance(picked === item.answer)} className={`${BIG} border-navy bg-navy text-white`}>
                        次へ
                      </button>
                    </div>
                  )}
                </div>
              </>
            )
          )}
        </section>
      )}

      {phase === "done" && (
        <section aria-labelledby="study-done" className="space-y-4 rounded-md border border-line bg-paper p-4 sm:p-6" data-testid="study-done">
          <h2 id="study-done" className="section-title">
            {stats.knew + stats.notYet > 0 ? "おつかれさまでした" : "今日の分はありません"}
          </h2>
          {stats.knew + stats.notYet > 0 && (
            <p>
              覚えていた {stats.knew}回・まだ {stats.notYet}回。
            </p>
          )}
          <p className="text-sm">
            {chapterLabel}：覚えた {summary.mastered}語 / {summary.total}語。
            {summary.nextDue !== null && `次の復習は${untilText(summary.nextDue, now)}です。`}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button size="lg" onClick={() => start(buildQueue(targets, progress, currentTime()).length === 0)}>
              続ける
            </Button>
            <Button size="lg" variant="secondary" onClick={() => setPhase("setup")}>
              章を選び直す
            </Button>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
            <LinkButton href={mode === "cards" ? "/words/quiz" : "/words/cards"} variant="secondary">
              {mode === "cards" ? "4択クイズで確かめる" : "カードで覚える"}
            </LinkButton>
            <LinkButton href={chapter === "all" ? "/practice" : `/practice#ch-${chapter}`} variant="secondary">
              章別の練習で問題を解く
            </LinkButton>
          </div>
        </section>
      )}

      {saveFailed && (
        <p role="status" className="mt-4 rounded-md border border-ng bg-[#fbeaea] p-3 text-sm text-ng">
          この端末（ブラウザ）では記録を保存できませんでした。覚える練習はそのまま続けられます。
        </p>
      )}
    </div>
  );
}
