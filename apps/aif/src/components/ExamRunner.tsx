"use client";
/*
  ================================================================
  ExamRunner：問題を始める → 解く → 提出する → 結果を見る、の流れ（模擬試験・分野別の練習で共通）
  ================================================================
  "use client" ＝ ブラウザで動く部品の印。選んだ答え・残り時間・今の問題の番号など、
  操作のたびに変わる値（状態）を持つので、ブラウザで動かす必要があります。

  ■ 正解はブラウザに先に来ない
    始めるときはサーバーアクション startExam が「問題文だけ」を返します。正解と解説は、
    提出したときの submitExam の結果で初めて届きます（src/app/actions.ts の説明）。

  ■ 今は保存しない（ゲストの最小版）
    画面を閉じたり再読み込みしたりすると、途中の解答は消えます。続きから再開する機能と、ログインして記録を残す機能は、
    MX-7 の後半で基本情報のアプリのしくみを使って足します。
*/

import { useEffect, useEffectEvent, useState } from "react";

import { startExam, submitExam, type GradedExam, type StartedExam } from "@/app/actions";
import { ResultView } from "@/components/ResultView";
import { Button } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { domainName } from "@/lib/domains";
import { formatClock, remainingSeconds } from "@/lib/timer";
import { LABELS, type Answers, type Label, type PublicQuestion } from "@/lib/types";

/** 画面の段階 */
type Phase = "ready" | "loading" | "solving" | "submitting" | "result";

/**
 * 1問について「解答済み」か（複数選択は、ちょうど決められた数を選んだときだけ解答済み）。
 *
 * @param q 問題
 * @param selected 選んだ記号
 */
function isAnswered(q: PublicQuestion, selected: Label[] | undefined): boolean {
  return !!selected && selected.length === q.answerCount;
}

/**
 * 出題の流れ。
 *
 * @param props.request startExam に渡す値（模擬試験か、どの分野の練習か）
 * @param props.startLabel 開始ボタンの文字
 */
export function ExamRunner({
  request,
  startLabel,
}: {
  request: { mode: "mock" } | { mode: "practice"; domain: number };
  startLabel: string;
}) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [error, setError] = useState("");
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [answers, setAnswers] = useState<Answers>({});
  const [marked, setMarked] = useState<Set<string>>(new Set()); // 見直しの印を付けた問題
  const [index, setIndex] = useState(0);
  const [endsAt, setEndsAt] = useState<number | null>(null); //   模擬試験の終わる時刻（練習は null）
  const [now, setNow] = useState(0); //                          残り時間の表示に使う「今の時刻」
  const [confirming, setConfirming] = useState(false); //        提出の確認を出しているか
  const [result, setResult] = useState<Extract<GradedExam, { ok: true }> | null>(null);

  /** 開始ボタン：サーバーに問題を選んでもらう */
  async function begin() {
    setPhase("loading");
    setError("");
    const started: StartedExam = await startExam(request);
    if (!started.ok) {
      setError(started.message);
      setPhase("ready");
      return;
    }
    setQuestions(started.questions);
    setAnswers({});
    setMarked(new Set());
    setIndex(0);
    const start = Date.now();
    setNow(start);
    setEndsAt(started.minutes === null ? null : start + started.minutes * 60_000);
    setPhase("solving");
  }

  /**
   * 提出する。複数選択で数が足りない問題は、未解答として送る（ちょうどの数を選ぶまで解答にならない決まり）。
   */
  async function submit() {
    setPhase("submitting");
    setConfirming(false);
    const sent: Answers = {};
    for (const q of questions) if (isAnswered(q, answers[q.id])) sent[q.id] = answers[q.id];
    const graded = await submitExam(
      questions.map((q) => q.id),
      sent,
    );
    if (!graded.ok) {
      setError(graded.message);
      setPhase("solving");
      return;
    }
    setResult(graded);
    setPhase("result");
    window.scrollTo({ top: 0 });
  }

  /*
    時間切れのときの処理。useEffectEvent ＝ effect（下のタイマー）の中から呼ぶための関数を作るフック。
    呼ばれたときの「いちばん新しい解答」で提出できる（タイマーを作り直さずに済む）。
  */
  const onTimeUp = useEffectEvent(() => {
    void submit();
  });

  /*
    残り時間：1秒ごとに「今の時刻」を読み直して描き直す。0 になったら自動で提出する（本番と同じ）。
    useEffect ＝ 画面を表示したあとに動かす処理。返す関数は、部品が消えるときに呼ばれて、タイマーを止める。
  */
  useEffect(() => {
    if (phase !== "solving" || endsAt === null) return;
    const timer = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (remainingSeconds(endsAt, t) === 0) {
        clearInterval(timer);
        onTimeUp();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, endsAt]);

  const remaining = endsAt === null ? null : remainingSeconds(endsAt, now);

  if (phase === "result" && result) {
    return <ResultView result={result} questions={questions} onRestart={() => setPhase("ready")} />;
  }

  if (phase === "ready" || phase === "loading") {
    return (
      <div>
        {error && (
          <Notice kind="warning" title="始められませんでした" className="mb-4" data-testid="start-error">
            <p>{error}</p>
          </Notice>
        )}
        <Button size="lg" onClick={() => void begin()} disabled={phase === "loading"} className="w-full sm:w-auto">
          {phase === "loading" ? "準備しています…" : startLabel}
        </Button>
      </div>
    );
  }

  const q = questions[index];
  const selected = answers[q.id] ?? [];
  const answeredCount = questions.filter((x) => isAnswered(x, answers[x.id])).length;

  /** 選択肢を押したとき：単一選択は入れ替え、複数選択は付け外し（決められた数までしか選べない） */
  function toggle(label: Label) {
    const cur = answers[q.id] ?? [];
    let next: Label[];
    if (q.answerCount === 1) next = [label];
    else if (cur.includes(label)) next = cur.filter((l) => l !== label);
    else if (cur.length < q.answerCount) next = [...cur, label];
    else return; // もう決められた数を選んでいる（外してから選び直す）
    setAnswers({ ...answers, [q.id]: next });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_14rem]">
      <div>
        {/* 上の帯：何問目か・残り時間・解答済みの数 */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-bold">
            問{index + 1} / {questions.length}
          </span>
          <span data-testid="answered-count">解答済み {answeredCount} / {questions.length}</span>
          {remaining !== null && (
            <span className={`font-bold tabular-nums ${remaining < 300 ? "text-ng" : ""}`} role="timer" aria-label="残り時間">
              残り {formatClock(remaining)}
            </span>
          )}
        </div>

        <Card as="section" aria-labelledby="q-title" data-testid="question">
          <p className="mb-1 text-xs text-sub">
            分野{q.domain}：{domainName(q.domain)}
          </p>
          <h2 id="q-title" className="sr-only">
            問{index + 1}
          </h2>
          {/* whitespace-pre-wrap ＝ 問題文の改行をそのまま出す */}
          <p className="mb-4 whitespace-pre-wrap">{q.question}</p>
          {q.answerCount > 1 && (
            <p className="mb-3 text-sm font-bold text-navy" data-testid="multi-note">
              （{q.answerCount}つ選択）あと {Math.max(0, q.answerCount - selected.length)} つ選んでください
            </p>
          )}
          <ul className="space-y-2">
            {q.choices.map((c, i) => {
              const label = LABELS[i];
              const on = selected.includes(label);
              return (
                <li key={label}>
                  {/*
                    aria-pressed ＝ 押された状態かどうかを読み上げソフトに伝える属性（選んだかどうか）。
                    色だけでなく「✓」の印でも選んだことを示す
                  */}
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(label)}
                    className={`flex min-h-11 w-full items-start gap-3 rounded-md border-2 px-3 py-2 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel ${
                      on ? "border-sel bg-blue-50" : "border-line bg-white hover:border-navy"
                    }`}
                  >
                    <span className="font-bold">{on ? "✓" : ""}{label}</span>
                    <span className="min-w-0 break-words">{c}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <label className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={marked.has(q.id)}
              onChange={() => {
                const next = new Set(marked);
                if (next.has(q.id)) next.delete(q.id);
                else next.add(q.id);
                setMarked(next);
              }}
            />
            あとで見直す
          </label>
        </Card>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setIndex(index - 1)} disabled={index === 0}>
            前へ
          </Button>
          <Button variant="secondary" onClick={() => setIndex(index + 1)} disabled={index === questions.length - 1}>
            次へ
          </Button>
          <Button onClick={() => setConfirming(true)} disabled={phase === "submitting"} className="ml-auto">
            {phase === "submitting" ? "採点しています…" : "提出する"}
          </Button>
        </div>

        {/* 提出の確認（ブラウザの確認ダイアログではなく、画面の中に出す） */}
        {confirming && (
          <Notice kind="warning" title="提出しますか？" className="mt-4" data-testid="confirm-submit">
            <p className="mb-3 text-sm">
              未解答が {questions.length - answeredCount} 問あります。提出すると、解答を変えられません。
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => void submit()}>提出する（採点）</Button>
              <Button variant="secondary" onClick={() => setConfirming(false)}>
                解答にもどる
              </Button>
            </div>
          </Notice>
        )}
        {error && (
          <Notice kind="error" className="mt-4">
            <p>{error}</p>
          </Notice>
        )}
      </div>

      {/* 問題番号の一覧：押すとその問題へ。解答済み・見直しの印を、色だけでなく文字でも示す */}
      <nav aria-label="問題番号の一覧" className="order-first lg:order-none">
        <ol className="grid grid-cols-8 gap-1 sm:grid-cols-10 lg:grid-cols-5">
          {questions.map((x, i) => {
            const done = isAnswered(x, answers[x.id]);
            const mark = marked.has(x.id);
            return (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-current={i === index ? "step" : undefined}
                  aria-label={`問${i + 1}${done ? "（解答済み）" : "（未解答）"}${mark ? "（見直し）" : ""}`}
                  className={`relative h-9 w-full rounded border text-xs tabular-nums ${
                    i === index ? "border-2 border-navy font-bold" : "border-line"
                  } ${done ? "bg-navy/10" : "bg-white"}`}
                >
                  {i + 1}
                  {mark && (
                    <span aria-hidden="true" className="absolute -top-1 -right-1 text-[10px] text-accent">
                      ●
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
