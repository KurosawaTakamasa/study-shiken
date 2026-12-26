"use client";
/*
  ================================================================
  ExamRunner：回を始める → 解く → 提出する → 結果を見る、の流れ（模擬試験・章別の練習で共通）
  ================================================================
  "use client" ＝ ブラウザで動く部品の印。選んだ答え・残り時間・今の問題など、
  操作のたびに変わる値（状態）を持つので、ブラウザで動かす必要があります。
  形は apps/aif の ExamRunner と同じで、ログインの部分を除き、共通テストの形（中問・小問・解答番号）に合わせました。

  ■ 呼ぶ先
    サーバーアクション（src/app/actions.ts）だけです。startExam で問題文を受け取り、submitExam で採点してもらいます。
    このアプリはログインなしの形なので、途中の解答はサーバーに保存しません（画面を閉じると消える）。

  ■ 正解はブラウザに先に来ない
    始めるときは「問題文だけ」が返ります。正解と解説は、提出したときの結果で初めて届きます（CLAUDE.md のルール1）。

  ■ 画面の形（共通テストの問題冊子とマークシートに近づける）
    1画面に1つの中問（第1問 A など）を出し、リード文 → 問1 → 問2… と並べます。
    小問ごとに、解答群（ChoicesView）の下に「解答番号 ［3］ ①②③④」のマークの欄を出し、記号を押して選びます。
    解答番号は回の中の通し番号です（packages/bio-core/src/sets.ts の markNumbers）。
*/

import { fieldName } from "@study-shiken/bio-core/fields";
import { choiceCount, type GradedSet } from "@study-shiken/bio-core/grading";
import { markNumbers, MOCK_MINUTE_OPTIONS, setQuestionIds } from "@study-shiken/bio-core/sets";
import { choiceSymbol } from "@study-shiken/bio-core/symbols";
import { markKey, type AnswerMap, type Part, type PublicQuestion } from "@study-shiken/bio-core/types";
import { useLeaveGuard } from "@study-shiken/ui/leave-guard";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { startExam, submitExam, type SetView } from "@/app/actions";
import { BlockView } from "@/components/BlockView";
import { ChoicesView } from "@/components/ChoicesView";
import { ResultView, type SetLink } from "@/components/ResultView";
import { Button } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { saveEntry } from "@/lib/history";
import { entryLabels } from "@/lib/labels";
import { formatClock, remainingSeconds } from "@/lib/timer";

/** 画面の段階 */
type Phase = "ready" | "loading" | "solving" | "submitting" | "result";

/**
 * 1問（中問）の、解答番号の鍵の並び。
 *
 * @param q 問題
 */
function keysOf(q: PublicQuestion): string[] {
  return q.parts.flatMap((p) => Array.from({ length: p.marks }, (_, i) => markKey(q.id, p.no, i + 1)));
}

/**
 * マークの欄（解答番号1つ分）。記号を押すと選び、もう一度押すと取り消す。
 *
 * @param props.number 解答番号（回の中の通し番号）
 * @param props.count 選択肢の数
 * @param props.value 今選んでいる選択肢の番号（なければ undefined）
 * @param props.onChange 選んだとき・取り消したとき
 */
function MarkRow({ number, count, value, onChange }: { number: number; count: number; value: number | undefined; onChange: (v: number | undefined) => void }) {
  return (
    // role="group" と aria-label で、読み上げソフトに「解答番号 3 の選択」というまとまりを伝える
    <div role="group" aria-label={`解答番号 ${number}`} className="flex flex-wrap items-center gap-2" data-testid="mark-row">
      <span className="mr-1 inline-flex h-9 min-w-9 items-center justify-center rounded border-2 border-navy px-1 text-sm font-bold text-navy">
        {number}
      </span>
      {Array.from({ length: count }, (_, i) => {
        const on = value === i;
        return (
          <button
            key={i}
            type="button"
            aria-pressed={on}
            aria-label={`${choiceSymbol(i)}${on ? "（選択中）" : ""}`}
            onClick={() => onChange(on ? undefined : i)}
            className={`h-11 w-11 rounded-full border-2 text-lg font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel ${
              on ? "border-sel bg-sel text-white" : "border-line bg-white text-ink hover:border-navy"
            }`}
          >
            {choiceSymbol(i)}
          </button>
        );
      })}
    </div>
  );
}

/**
 * 小問1つ（文・解答群・マークの欄）。1問ずつの画面（src/components/single/SingleView.tsx）でも使う（2026-11-30）。
 *
 * @param props.q 問題
 * @param props.part 小問
 * @param props.numbers 解答番号の通し番号
 * @param props.answers 今の解答
 * @param props.onPick 選んだとき
 */
export function PartView({
  q,
  part,
  numbers,
  answers,
  onPick,
}: {
  q: PublicQuestion;
  part: Part;
  numbers: Record<string, number>;
  answers: AnswerMap;
  onPick: (key: string, v: number | undefined) => void;
}) {
  return (
    <section aria-label={`問${part.no}`} className="border-t border-line pt-4">
      <h3 className="mb-2 font-bold text-navy">問{part.no}</h3>
      <BlockView blocks={part.stem} />
      <div className="mt-3">
        <ChoicesView choices={part.choices} />
      </div>
      <div className="mt-3 space-y-2 rounded-md bg-bg p-3">
        {part.marks > 1 && (
          <p className="text-sm font-bold text-navy" data-testid="multi-note">
            {part.marks}つ選んでください{part.unordered ? "（解答の順序は問いません）" : ""}
          </p>
        )}
        {Array.from({ length: part.marks }, (_, i) => {
          const k = markKey(q.id, part.no, i + 1);
          return <MarkRow key={k} number={numbers[k]} count={choiceCount(part.choices)} value={answers[k]} onChange={(v) => onPick(k, v)} />;
        })}
      </div>
    </section>
  );
}

/**
 * 出題の流れ。
 *
 * @param props.setId 回の ID
 * @param props.startLabel 開始ボタンの文字
 * @param props.minutes 時間の目安（分）。章別の練習は null（時間の制限なし）
 * @param props.next 次の回（ID と名前だけ。結果画面の「次の回を解く」に使う）。最後の回なら null
 * @param props.practiceByField 章ごとの練習の第1回（ID と名前だけ。結果画面の「苦手な章の練習」に使う）
 */
export function ExamRunner({
  setId,
  startLabel,
  minutes,
  next,
  practiceByField,
}: {
  setId: string;
  startLabel: string;
  minutes: number | null;
  next: SetLink | null;
  practiceByField: Partial<Record<number, SetLink>>;
}) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [error, setError] = useState("");
  const [chosenMinutes, setChosenMinutes] = useState<number | null>(minutes);
  const [set, setSet] = useState<SetView | null>(null);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [index, setIndex] = useState(0);
  const [endsAt, setEndsAt] = useState<number | null>(null); // 終わる時刻（時間なしは null）
  const [now, setNow] = useState(0); //                       残り時間の表示に使う「今の時刻」
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<{ graded: GradedSet; saved: boolean } | null>(null);

  /*
    解いている途中（提出の採点を待っているあいだも含む）は、「途中です」の印を立てる（packages/ui/src/leave-guard.ts。2026-11-30）。
    スマホで上へ引っぱって更新したときは、画面の中の確認ダイアログにこの文を出し、ブラウザの再読み込みでは確認を出します。
    ファイル先頭の「呼ぶ先」のとおり、途中の解答は保存していないので、読み込み直すと消えることを知らせます。
  */
  useLeaveGuard(
    phase === "solving" || phase === "submitting",
    "途中の解答は保存していません。読み込み直すと、選んだ答えがすべて消えて、最初からになります。",
  );

  // 開始の操作が近づいたら問題文だけ先に取得する。タイマーはクリック後に開始する。
  const prepared = useRef<{ id: string; request: ReturnType<typeof startExam> } | null>(null);
  function prepare() {
    if (phase !== "ready" || prepared.current?.id === setId) return;
    const request = startExam(setId);
    prepared.current = { id: setId, request };
    // 先読みの通信が失敗しても、開始時にもう一度取得できるようにする。
    void request.catch(() => {
      if (prepared.current?.request === request) prepared.current = null;
    });
  }

  async function begin() {
    setPhase("loading");
    setError("");
    try {
      const cached = prepared.current;
      prepared.current = null;
      const r = await (cached?.id === setId ? cached.request : startExam(setId));
      if (!r.ok) {
        setError(r.message);
        setPhase("ready");
        return;
      }
      setSet(r.set);
      setQuestions(r.questions);
      setAnswers({});
      setIndex(0);
      setNow(Date.now());
      setEndsAt(chosenMinutes === null ? null : Date.now() + chosenMinutes * 60_000);
      setPhase("solving");
    } catch {
      setError("始められませんでした。通信の状態を確かめて、もう一度お試しください。");
      setPhase("ready");
    }
  }

  /** 提出する（サーバーで採点してもらい、結果をこの端末に記録する） */
  async function submit() {
    setPhase("submitting");
    setConfirming(false);
    try {
      const g = await submitExam(setId, answers);
      if (!g.ok) throw new Error(g.message);
      const saved = saveEntry({
        setId,
        title: set?.title ?? setId,
        at: new Date().toISOString(),
        earned: g.earned,
        max: g.max,
        byField: g.byField.map((f) => ({ field: f.key, earned: f.earned, max: f.max })),
      });
      setResult({ graded: g, saved });
    } catch (e) {
      setError(e instanceof Error ? e.message : "提出できませんでした。もう一度お試しください。");
      setPhase("solving");
      return;
    }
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
    残り時間：1秒ごとに「今の時刻」を読み直して描き直す。0 になったら自動で提出する。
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

  if (phase === "result" && result && set) {
    return (
      <ResultView
        result={result.graded}
        set={set}
        questions={questions}
        saved={result.saved}
        onRestart={() => setPhase("ready")}
        next={next}
        practiceByField={practiceByField}
      />
    );
  }

  if (phase === "ready" || phase === "loading" || !set) {
    return (
      <div>
        {error && (
          <Notice kind="warning" title="始められませんでした" className="mb-4" data-testid="start-error">
            <p>{error}</p>
          </Notice>
        )}
        {minutes !== null && (
          // 模擬試験の時間：30分（生物基礎1つの目安）か、60分（本番の2つ分の時間）を選べる
          <fieldset className="mb-4">
            <legend className="mb-2 text-sm font-bold">時間</legend>
            <div className="flex flex-wrap gap-4">
              {MOCK_MINUTE_OPTIONS.map((m) => (
                <label key={m} className="inline-flex min-h-11 items-center gap-2">
                  <input type="radio" name="minutes" value={m} checked={chosenMinutes === m} onChange={() => setChosenMinutes(m)} />
                  {m}分{m === minutes ? "（目安）" : ""}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <Button
          size="lg"
          onPointerEnter={prepare}
          onFocus={prepare}
          onPointerDown={prepare}
          onClick={() => void begin()}
          disabled={phase === "loading"}
          className="w-full sm:w-auto"
        >
          {phase === "loading" ? "準備しています…" : startLabel}
        </Button>
        <p className="mt-3 text-sm text-sub" data-testid="record-note">
          登録なしで解けます。結果は、この端末（ブラウザ）の中にだけ記録され、サーバーには送られません。
        </p>
      </div>
    );
  }

  const labels = entryLabels(set);
  const numbers = markNumbers(questions);
  const allKeys = questions.flatMap(keysOf);
  const answeredCount = allKeys.filter((k) => answers[k] !== undefined).length;
  const q = questions[index];
  const remaining = endsAt === null ? null : remainingSeconds(endsAt, now);

  /** マークを選んだ・取り消したとき */
  function pick(key: string, v: number | undefined) {
    const next = { ...answers };
    if (v === undefined) delete next[key];
    else next[key] = v;
    setAnswers(next);
  }

  return (
    // data-focus-screen ＝ 問題を解いている画面の印。この画面では、暗い表示と下のタブバーを使わない（本番に近い白い画面で集中できるように。packages/ui/src/mobile.css）
    <div className="grid gap-4 lg:grid-cols-[1fr_13rem]" data-focus-screen>
      <div className="min-w-0">
        {/* 上の帯：今の中問・解答済みの数・残り時間 */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-bold">
            {labels[index]?.label}（{index + 1} / {questions.length}）
          </span>
          <span data-testid="answered-count">
            解答済み {answeredCount} / {allKeys.length}
          </span>
          {remaining !== null && (
            <span className={`font-bold tabular-nums ${remaining < 300 ? "text-ng" : ""}`} role="timer" aria-label="残り時間">
              残り {formatClock(remaining)}
            </span>
          )}
        </div>

        {set.preview && (
          <p className="mb-3 rounded-md border border-accent/60 bg-accent/10 p-2 text-sm" data-testid="preview-note">
            見本：この回は、確認がまだ済んでいない問題で組んだ見本です。
          </p>
        )}

        {/* max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（画面の端とカードの余白が重なり、問題文の幅が狭くなるため。2026-12-12） */}
        <Card as="section" aria-labelledby="q-title" className="max-sm:p-3" data-testid="question">
          <h2 id="q-title" className="section-title mb-1">
            {labels[index]?.label}
          </h2>
          <p className="mb-3 text-xs text-sub">
            分野{q.field}：{fieldName(q.field)}
            {q.fictional ? "　※ 実験の設定や数値には，架空のものを含みます。" : ""}
          </p>
          <div className="space-y-4">
            {q.lead && <BlockView blocks={q.lead} />}
            {q.parts.map((p) => (
              <PartView key={p.no} q={q} part={p} numbers={numbers} answers={answers} onPick={pick} />
            ))}
          </div>
        </Card>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => { setIndex(index - 1); window.scrollTo({ top: 0 }); }} disabled={index === 0}>
            前へ
          </Button>
          <Button variant="secondary" onClick={() => { setIndex(index + 1); window.scrollTo({ top: 0 }); }} disabled={index === questions.length - 1}>
            次へ
          </Button>
          <Button onClick={() => setConfirming(true)} disabled={phase === "submitting"} className="ml-auto">
            {phase === "submitting" ? "採点しています…" : "提出する"}
          </Button>
        </div>

        {/* 提出の確認（ブラウザの確認ダイアログではなく、画面の中に出す） */}
        {confirming && (
          <Notice kind="warning" title="提出しますか？" className="mt-4" data-testid="confirm-submit">
            <p className="mb-3 text-sm">未解答の解答番号が {allKeys.length - answeredCount} 個あります。提出すると、解答を変えられません。</p>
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

      {/* 中問の一覧：押すとその中問へ。すべての解答番号に答えたかを、色だけでなく文字でも示す */}
      <nav aria-label="問題の一覧" className="order-first lg:order-none">
        <ol className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
          {setQuestionIds(set).map((id, i) => {
            const qq = questions.find((x) => x.id === id);
            const keys = qq ? keysOf(qq) : [];
            const done = keys.filter((k) => answers[k] !== undefined).length;
            const all = keys.length > 0 && done === keys.length;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-current={i === index ? "step" : undefined}
                  className={`min-h-11 w-full rounded border px-2 text-left text-sm ${i === index ? "border-2 border-navy font-bold" : "border-line"} ${all ? "bg-navy/10" : "bg-white"}`}
                >
                  {labels[i]?.label}
                  <span className="ml-1 text-xs text-sub tabular-nums">
                    {done}/{keys.length}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
