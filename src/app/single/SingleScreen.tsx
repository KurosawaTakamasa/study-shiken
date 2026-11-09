"use client";
/*
  ================================================================
  SingleScreen：1問ずつモードと、間違えた問題の解き直しの画面
  ================================================================
  "use client" ＝ ブラウザで動く部品。ログイン状態を読み、ボタンを押すたびにサーバーとやり取りするため。

  ■ 画面の流れ
    ゲスト                 … ログインの案内だけを出す（API は呼ばない）
    ログイン中             … まず条件なしで getQuestions を呼び、問題の数を受け取る
                             「有料会員向けです」と断られたら、案内を出す（判定はサーバーがする）
    有料会員               … 条件を選んで開始 → 1問解く → 正誤と解説 → 次の問題 …
    10問解き終えたら       … もう一度サーバーに聞き、解いた結果を反映した順番で次の10問を受け取る

  ■ 2つのタブ
    1問ずつ           … getQuestions（分野・細かい分野・難易度で絞る）
    間違えた問題      … getRetryQuestions（まちがえたまま「克服済み」でない問題）
    採点はどちらも submitSingle。正解すると、その問題は「克服済み」になる。

  ■ 正解・解説について
    問題を受け取る時点では、正解・解説はブラウザに届きません。
    解答して submitSingle が採点したあとにだけ、その1問分が届きます（CLAUDE.md の「絶対に守るルール」1）。
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import type { QuestionProgress } from "../../../shared/single-mode";
import { FontScaleSlider } from "@/components/exam/FontScaleSlider";
import { ExplanationView } from "@/components/question/ExplanationView";
import { QuestionView } from "@/components/question/QuestionView";
import {
  fetchRetryQuestions,
  fetchSingleQuestions,
  submitSingleAnswer,
  type SingleFilter,
  type SingleResult,
} from "@/lib/api";
import { loadFontScale, saveFontScale } from "@/lib/guest-storage";
import { useMounted } from "@/lib/use-mounted";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  CHOICES,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  SUB_CATEGORIES_BY_CATEGORY,
  SUB_CATEGORY_LABELS,
  UNCLASSIFIED,
  type Category,
  type Choice,
  type Difficulty,
  type QuestionBody,
  type SubCategory,
} from "@/types/question";

/** タブ：filter＝1問ずつ（条件で絞る）、retry＝間違えた問題の解き直し */
type Tab = "filter" | "retry";

/** 画面の状態 */
type Phase =
  | "checking" //  最初の確認中（有料会員か、問題がいくつあるか）
  | "locked" //    有料会員でない
  | "setup" //     条件を選ぶ・解き直しを始める前
  | "loading" //   問題を受け取っている
  | "solving" //   1問を解いている（または解説を見ている）
  | "empty" //     出す問題がない
  | "error";

/** 出題する問題1問分（本文と、その人の状況） */
type QueueItem = { body: QuestionBody; progress: QuestionProgress | "retry" };

/** 状況を画面に出すときの文字（色だけで区別しないよう、文字で示す） */
const PROGRESS_LABELS: Record<QueueItem["progress"], string> = {
  unanswered: "未解答",
  wrong: "前回まちがえた問題",
  correct: "前回正解した問題",
  retry: "間違えた問題の解き直し",
};

/** 断られた理由が「有料会員でない」かどうか（Lambda の requirePremium のメッセージ） */
function isPremiumError(e: unknown): boolean {
  return e instanceof Error && e.message.includes("有料会員");
}

/** 1問ずつモード・解き直しの画面 */
export function SingleScreen() {
  const mounted = useMounted();
  const { authStatus: rawStatus } = useAuthenticator((ctx) => [ctx.authStatus]);
  const authStatus = mounted ? rawStatus : "configuring";
  const signedIn = authStatus === "authenticated";

  const [tab, setTab] = useState<Tab>("filter");
  const [phase, setPhase] = useState<Phase>("checking");
  const [message, setMessage] = useState(""); //        empty・error のときに出す文
  const [overview, setOverview] = useState(""); //      問題の数の説明（例：「全部で135問（未解答 120 …）」）
  const [filter, setFilter] = useState<SingleFilter>({ category: null, subCategory: null, difficulty: null });
  const [queue, setQueue] = useState<QueueItem[]>([]); // 受け取った問題（出す順）
  const [index, setIndex] = useState(0); //               今解いている問題の位置
  const [chosen, setChosen] = useState<Choice | null>(null);
  const [result, setResult] = useState<SingleResult | null>(null); // 採点の結果（解答する前は null）
  const [busy, setBusy] = useState(false);
  const [score, setScore] = useState({ answered: 0, correct: 0 }); // この画面を開いてから解いた数
  const [fontScale, setFontScale] = useState(100);

  /*
    最初の確認：条件なしで問題を受け取り、有料会員かどうかと、問題の数を知る。
    ログインしているときだけ呼ぶ（ゲストには API を呼ばずに案内を出す）。
  */
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetchSingleQuestions({ category: null, subCategory: null, difficulty: null })
      .then((res) => {
        if (cancelled) return;
        setOverview(
          `全部で ${res.total} 問（未解答 ${res.counts.unanswered}・前回まちがえた ${res.counts.wrong}・前回正解 ${res.counts.correct}）`,
        );
        setFontScale(loadFontScale());
        setPhase("setup");
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setMessage((e as Error).message);
        setPhase(isPremiumError(e) ? "locked" : "error");
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  /**
   * 問題を受け取って、1問目から解き始める。
   * 10問を解き終えたときにも呼び、続きを受け取る。
   *
   * @param source どちらのタブの問題か
   * @param f 1問ずつモードの条件（解き直しでは使わない）
   */
  async function load(source: Tab, f: SingleFilter) {
    setPhase("loading");
    try {
      let items: QueueItem[];
      if (source === "filter") {
        const res = await fetchSingleQuestions(f);
        items = res.questions;
        setOverview(
          `条件に合う問題 ${res.total} 問（未解答 ${res.counts.unanswered}・前回まちがえた ${res.counts.wrong}・前回正解 ${res.counts.correct}）`,
        );
        if (res.total === 0) setMessage("条件に合う問題がありません。条件を変えてください。");
      } else {
        const res = await fetchRetryQuestions();
        items = res.questions.map((body) => ({ body, progress: "retry" as const }));
        setOverview(`解き直す問題 ${res.total} 問`);
        if (res.total === 0) setMessage("間違えたままの問題はありません。すべて克服済みです。");
      }
      setQueue(items);
      setIndex(0);
      setChosen(null);
      setResult(null);
      setPhase(items.length === 0 ? "empty" : "solving");
    } catch (e) {
      setMessage((e as Error).message);
      setPhase(isPremiumError(e) ? "locked" : "error");
    }
  }

  /** 選んだ答えを送って採点を受ける */
  async function answer() {
    const item = queue[index];
    if (!item || !chosen || busy) return;
    setBusy(true);
    try {
      const res = await submitSingleAnswer(item.body.id, chosen);
      setResult(res);
      setScore((s) => ({ answered: s.answered + 1, correct: s.correct + (res.correct ? 1 : 0) }));
    } catch (e) {
      setMessage((e as Error).message);
      setPhase(isPremiumError(e) ? "locked" : "error");
    } finally {
      setBusy(false);
    }
  }

  /** 次の問題へ。受け取った分を解き終えたら、続きを受け取る */
  function next() {
    if (index + 1 < queue.length) {
      setIndex(index + 1);
      setChosen(null);
      setResult(null);
      window.scrollTo({ top: 0 });
    } else {
      void load(tab, filter);
    }
  }

  /** タブを切り替える（解いている途中の問題は、そこでやめる） */
  function switchTab(t: Tab) {
    setTab(t);
    setQueue([]);
    setResult(null);
    if (phase !== "checking" && phase !== "locked") setPhase("setup");
  }

  // ---------------------------------------------------------------
  // 表示
  // ---------------------------------------------------------------

  if (authStatus === "configuring") return <p className="text-sub">読み込んでいます…</p>;

  if (authStatus === "unauthenticated") {
    return (
      <Notice testId="single-login">
        <p className="mb-3">🔒 1問ずつモードは、有料会員向けの機能です。ログインしてお使いください。</p>
        <Link href="/login?next=/single" className="inline-block rounded bg-navy px-4 py-2 font-bold text-white">
          ログイン・新規登録
        </Link>
      </Notice>
    );
  }

  if (phase === "checking") return <p className="text-sub">読み込んでいます…</p>;

  if (phase === "locked") {
    return (
      <Notice testId="single-locked">
        <p className="mb-2">🔒 1問ずつモードと、間違えた問題の解き直しは、有料会員向けの機能です。</p>
        <p className="mb-3">
          <Link href="/pricing" className="inline-block rounded bg-navy px-4 py-2 font-bold text-white hover:bg-navy2">
            料金プランを見る
          </Link>
        </p>
        <p className="text-sm text-sub">
          無料で解ける
          <Link href="/mock" className="text-navy underline">
            模擬試験 第1回
          </Link>
          と
          <Link href="/practice" className="text-navy underline">
            練習 第1〜3回
          </Link>
          も、ぜひお試しください。
        </p>
      </Notice>
    );
  }

  const item = phase === "solving" ? queue[index] : undefined;

  return (
    <div>
      {/* タブ。role="tablist" などは、読み上げソフトに「タブの切り替え」だと伝えるための属性 */}
      <div role="tablist" aria-label="解き方" className="mb-4 flex gap-2 border-b border-line">
        {(
          [
            ["filter", "分野・難易度を選ぶ"],
            ["retry", "間違えた問題を解き直す"],
          ] as const
        ).map(([t, label]) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => switchTab(t)}
            className={`-mb-px rounded-t border px-3 py-2 text-sm ${
              tab === t ? "border-line border-b-paper bg-paper font-bold" : "border-transparent text-sub"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {overview && (
        <p className="mb-3 text-sm text-sub" data-testid="single-overview">
          {overview}
        </p>
      )}

      {phase === "setup" && tab === "filter" && (
        <FilterForm value={filter} onChange={setFilter} onStart={() => void load("filter", filter)} />
      )}

      {phase === "setup" && tab === "retry" && (
        <Notice>
          <p className="mb-3">
            これまでにまちがえた問題（模擬試験・練習・1問ずつのすべて）を、もう一度解きます。
            正解すると「克服済み」になり、ここには出なくなります。
          </p>
          <button
            type="button"
            onClick={() => void load("retry", filter)}
            className="rounded bg-navy px-4 py-2 font-bold text-white hover:bg-navy2"
          >
            解き直しを始める
          </button>
        </Notice>
      )}

      {phase === "loading" && <p className="text-sub">問題を受け取っています…</p>}

      {(phase === "empty" || phase === "error") && (
        <Notice>
          <p className={`mb-3 ${phase === "error" ? "text-ng" : ""}`} role={phase === "error" ? "alert" : undefined}>
            {message}
          </p>
          <button type="button" onClick={() => setPhase("setup")} className="text-navy underline">
            {tab === "filter" ? "条件を選び直す" : "戻る"}
          </button>
        </Notice>
      )}

      {item && (
        <section aria-label="問題">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="rounded border border-line bg-paper px-2 py-0.5" data-testid="single-progress">
              {PROGRESS_LABELS[item.progress]}
            </span>
            <span className="text-sub">
              {CATEGORY_LABELS[item.body.category]}・{DIFFICULTY_LABELS[item.body.difficulty]}
            </span>
            <span className="text-sub" data-testid="single-score">
              この回：{score.correct} / {score.answered} 問 正解
            </span>
          </div>
          <div className="mb-3 flex items-center gap-2">
            <FontScaleSlider
              value={fontScale}
              onChange={(v) => {
                setFontScale(v);
                saveFontScale(v);
              }}
            />
          </div>

          <article className="mb-4 rounded-md border border-line bg-paper p-4 sm:p-6" data-question-id={item.body.id}>
            <QuestionView question={item.body} fontScale={fontScale} />
          </article>

          <AnswerButtons
            optionCount={item.body.optionCount}
            chosen={result ? result.chosen : chosen}
            disabled={result !== null || busy}
            onChoose={setChosen}
          />

          {!result ? (
            <button
              type="button"
              onClick={() => void answer()}
              disabled={!chosen || busy}
              className="mb-6 w-full rounded bg-navy px-6 py-3 font-bold text-white hover:bg-navy2 disabled:opacity-50 sm:w-auto"
            >
              {busy ? "採点しています…" : "解答する"}
            </button>
          ) : (
            <Feedback result={result} fontScale={fontScale} onNext={next} />
          )}
        </section>
      )}
    </div>
  );
}

// -----------------------------------------------------------------
// 部品
// -----------------------------------------------------------------

/** 枠で囲んだ案内 */
function Notice({ children, testId }: { children: React.ReactNode; testId?: string }) {
  return (
    <div className="rounded-md border border-line bg-paper p-4" data-testid={testId}>
      {children}
    </div>
  );
}

/**
 * 絞り込みの条件を選ぶフォーム。
 * 細かい分野の選択肢は、選んだ分野に合わせて変わります（分野を変えたら、細かい分野は「すべて」に戻す）。
 *
 * @param props.value 今の条件
 * @param props.onChange 条件を変えたときに呼ぶ関数
 * @param props.onStart 「開始する」を押したときに呼ぶ関数
 */
function FilterForm({
  value,
  onChange,
  onStart,
}: {
  value: SingleFilter;
  onChange: (f: SingleFilter) => void;
  onStart: () => void;
}) {
  // 細かい分野の選択肢：分野を選んでいればその分野のもの、選んでいなければ全部。未分類は最後に付ける
  const subs: SubCategory[] = [
    ...(value.category ? SUB_CATEGORIES_BY_CATEGORY[value.category] : CATEGORIES.flatMap((c) => SUB_CATEGORIES_BY_CATEGORY[c])),
    UNCLASSIFIED,
  ];
  const selectClass = "w-full rounded border border-line bg-white px-3 py-2";
  // label の htmlFor と select の id を同じにして、文字と選択欄を結びつける（読み上げでも「分野」と読まれる）

  return (
    <form
      className="grid gap-3 rounded-md border border-line bg-paper p-4 sm:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault(); // フォームの送信でページが読み込み直されないようにする
        onStart();
      }}
    >
      <div>
        <label htmlFor="filter-category" className="mb-1 block text-sm font-bold">
          分野
        </label>
        <select
          id="filter-category"
          className={selectClass}
          value={value.category ?? ""}
          onChange={(e) =>
            onChange({ ...value, category: (e.target.value || null) as Category | null, subCategory: null })
          }
        >
          <option value="">すべて</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="filter-subCategory" className="mb-1 block text-sm font-bold">
          細かい分野
        </label>
        <select
          id="filter-subCategory"
          className={selectClass}
          value={value.subCategory ?? ""}
          onChange={(e) => onChange({ ...value, subCategory: (e.target.value || null) as SubCategory | null })}
        >
          <option value="">すべて</option>
          {subs.map((s) => (
            <option key={s} value={s}>
              {SUB_CATEGORY_LABELS[s]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="filter-difficulty" className="mb-1 block text-sm font-bold">
          難易度
        </label>
        <select
          id="filter-difficulty"
          className={selectClass}
          value={value.difficulty ?? ""}
          onChange={(e) =>
            onChange({ ...value, difficulty: e.target.value ? (Number(e.target.value) as Difficulty) : null })
          }
        >
          <option value="">すべて</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {DIFFICULTY_LABELS[d]}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-3">
        <button type="submit" className="w-full rounded bg-navy px-6 py-3 font-bold text-white hover:bg-navy2 sm:w-auto">
          開始する
        </button>
      </div>
    </form>
  );
}

/**
 * 解答ボタン（「ア」「イ」…を選択肢の数だけ並べる）。
 *
 * @param props.optionCount 選択肢の数
 * @param props.chosen 選んでいる答え
 * @param props.disabled 押せないようにするか（採点のあと）
 * @param props.onChoose 押したときに呼ぶ関数
 */
function AnswerButtons({
  optionCount,
  chosen,
  disabled,
  onChoose,
}: {
  optionCount: number;
  chosen: Choice | null;
  disabled: boolean;
  onChoose: (c: Choice) => void;
}) {
  return (
    <section aria-label="解答" className="mb-4 rounded-md border border-line bg-paper p-3">
      <p className="mb-2 text-sm font-bold">
        解答
        <span className="ml-2 font-normal text-sub">（選択中：{chosen ?? "なし"}）</span>
      </p>
      <div className="flex flex-wrap gap-2">
        {CHOICES.slice(0, optionCount).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={chosen === c}
            disabled={disabled}
            onClick={() => onChoose(c)}
            className={`h-11 min-w-11 rounded border-2 px-3 text-lg font-bold disabled:cursor-default ${
              chosen === c ? "border-sel bg-sel text-white" : "border-line bg-white enabled:hover:border-sel"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * 採点のあとの表示：正誤・克服済み・解説・「次の問題へ」。
 *
 * @param props.result submitSingle の結果
 * @param props.fontScale 文字の大きさ（%）
 * @param props.onNext 「次の問題へ」を押したときに呼ぶ関数
 */
function Feedback({
  result,
  fontScale,
  onNext,
}: {
  result: SingleResult;
  fontScale: number;
  onNext: () => void;
}) {
  return (
    <div className="mb-6">
      {/* 正誤は、色だけでなく ◯・× の記号と文字でも示す */}
      <p
        role="status"
        data-testid="single-verdict"
        className={`mb-3 rounded-md border-2 px-4 py-3 text-lg font-bold ${
          result.correct ? "border-ok bg-green-50 text-ok" : "border-ng bg-red-50 text-ng"
        }`}
      >
        {result.correct ? "◯ 正解です" : `× 不正解です（正解は ${result.answer}）`}
        {result.overcame && <span className="ml-2 text-base">この問題は「克服済み」になりました</span>}
      </p>
      <div className="mb-4 rounded-md border border-line bg-paper p-4 sm:p-6">
        <ExplanationView questionKey={result.key} fontScale={fontScale} />
      </div>
      <button
        type="button"
        onClick={onNext}
        className="w-full rounded bg-navy px-6 py-3 font-bold text-white hover:bg-navy2 sm:w-auto"
      >
        次の問題へ
      </button>
    </div>
  );
}
