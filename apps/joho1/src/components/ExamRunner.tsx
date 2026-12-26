"use client";
/*
  ================================================================
  ExamRunner：回を始める → 解く → 提出する → 結果を見る、の流れ（模擬試験・論点の練習で共通）
  ================================================================
  "use client" ＝ ブラウザで動く部品の印。マークした解答・残り時間・今の問題など、
  操作のたびに変わる値（状態）を持つので、ブラウザで動かす必要があります。
  形は AWS AI のアプリの ExamRunner（apps/aif/src/components/ExamRunner.tsx）のゲストの流れと同じです。

  ■ 正解はブラウザに先に来ない
    始めるときは、サーバーアクション startExam が「問題文だけ」を返します。
    正解と解説は、提出したとき（submitExam）の結果で初めて届きます（CLAUDE.md のルール1）。

  ■ 画面の形（問題冊子とマークの解答欄。docs/spec/12-joho1.md 6-2）
    パソコンの幅（1024px 以上）… 左に問題文、右に解答欄。解答欄は画面を動かしてもついてくる（sticky）
    スマホの幅 … 問題文の下に解答欄
    大問の解く順は自由です（本番も自由なため）。上の「問題の一覧」から好きな問題へ移れます。

  ■ 記録
    結果は、この端末の localStorage にだけ残します（src/lib/use-guest-records.ts）。サーバーには送りません。
    途中の解答は残しません（画面を閉じると消える）。続きから再開する機能は、あとの段階で足します。
*/

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { useLeaveGuard } from "@study-shiken/ui/leave-guard";

import type { GradedSet } from "@study-shiken/joho1-core/grading";
import { questionLabels, type SetSection } from "@study-shiken/joho1-core/sets";
import { areaName } from "@study-shiken/joho1-core/topics";
import type { AnswerMap, PublicQuestion } from "@study-shiken/joho1-core/types";

import { startExam, submitExam } from "@/app/actions";
import { AnswerSheet } from "@/components/exam/AnswerSheet";
import { QuestionView } from "@/components/question/QuestionView";
import { ResultView, type NextSetRef, type RelatedWordMap, type StudyLinks } from "@/components/ResultView";
import { Button } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { formatClock, remainingSeconds } from "@/lib/timer";
import { saveGuestRecord } from "@/lib/use-guest-records";

/** 画面の段階 */
type Phase = "ready" | "loading" | "solving" | "submitting" | "result";

/**
 * まだマークしていない空欄の数。
 *
 * @param qs 問題
 * @param answers 今の解答
 */
function countOpen(qs: PublicQuestion[], answers: AnswerMap): number {
  return qs.reduce((n, q) => n + q.blanks.filter((b) => !answers[q.id]?.[b.id]).length, 0);
}

/**
 * 出題の流れ。
 *
 * @param props.setId 回の ID
 * @param props.title 回の名前（記録に残す）
 * @param props.startLabel 開始ボタンの文字
 * @param props.relatedWords 問題の ID → その問題の論点の用語（結果の画面の「関係する用語」に出す。用語は答えではないので、先に渡してよい）
 * @param props.nextSet 次に解く回（結果の画面の「次の回を解く」。最後の回なら null）
 * @param props.studyLinks 分野の記事と論点のページ（結果の画面の「苦手な分野・論点」の案内に使う。正解・解説は入っていない）
 */
export function ExamRunner({
  setId,
  title,
  startLabel,
  relatedWords = {},
  nextSet = null,
  studyLinks,
}: {
  setId: string;
  title: string;
  startLabel: string;
  relatedWords?: RelatedWordMap;
  nextSet?: NextSetRef | null;
  studyLinks?: StudyLinks;
}) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [error, setError] = useState("");
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [sections, setSections] = useState<SetSection[]>([]);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [index, setIndex] = useState(0);
  const [endsAt, setEndsAt] = useState<number | null>(null); // 模擬試験の終わる時刻（練習は null）
  const [now, setNow] = useState(0); //                        残り時間の表示に使う「今の時刻」
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<{ graded: GradedSet; saved: boolean } | null>(null);

  /*
    解いている途中（提出の採点を待っているあいだも含む）は、「途中です」の印を立てる（packages/ui/src/leave-guard.ts。2026-11-30）。
    スマホで上へ引っぱって更新したときは、画面の中の確認ダイアログにこの文を出し、ブラウザの再読み込みでは確認を出します。
    ファイル先頭の「記録」のとおり、途中の解答は残していないので、読み込み直すと消えることを知らせます。
  */
  useLeaveGuard(
    phase === "solving" || phase === "submitting",
    "途中の解答は保存していません。読み込み直すと、マークした答えがすべて消えて、最初からになります。",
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
      setQuestions(r.questions);
      setSections(r.sections);
      setAnswers({});
      setIndex(0);
      const t = Date.now();
      setNow(t);
      setEndsAt(r.minutes === null ? null : t + r.minutes * 60_000);
      setPhase("solving");
    } catch {
      setError("始められませんでした。通信の状態を確かめて、もう一度お試しください。");
      setPhase("ready");
    }
  }

  /** 提出する（サーバーで採点し、結果を端末に記録する） */
  async function submit() {
    setPhase("submitting");
    setConfirming(false);
    try {
      const g = await submitExam(setId, answers);
      if (!g.ok) throw new Error(g.message);
      const saved = saveGuestRecord({
        setId,
        title,
        earned: g.earned,
        points: g.points,
        sections: g.sections.map((s) => ({ title: s.title, earned: s.earned, points: s.points })),
        at: new Date().toISOString(),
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
    残り時間：1秒ごとに「今の時刻」を読み直して描き直す。0 になったら自動で提出する（本番と同じく、時間で終わる）。
    残り時間は「終わる時刻 − 今の時刻」で毎回計算する（別のタブにしている間にずれないように。src/lib/timer.ts）。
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

  if (phase === "result" && result) {
    return (
      <ResultView
        result={result.graded}
        questions={questions}
        sections={sections}
        saved={result.saved}
        relatedWords={relatedWords}
        nextSet={nextSet}
        studyLinks={studyLinks}
        setId={setId}
        onRestart={() => {
          setResult(null);
          setPhase("ready");
        }}
      />
    );
  }

  if (phase === "ready" || phase === "loading") {
    return (
      <div>
        {error && (
          <Notice kind="warning" title="始められませんでした" className="mb-4" data-testid="start-error">
            <p>{error}</p>
          </Notice>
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
        <p className="mt-3 text-sm text-sub">登録は要りません。結果は、この端末のブラウザの中だけに残ります。</p>
      </div>
    );
  }

  const q = questions[index];
  const labels = questionLabels(sections);
  const remaining = endsAt === null ? null : remainingSeconds(endsAt, now);
  const open = countOpen(questions, answers);

  return (
    // data-focus-screen ＝ 問題を解いている画面の印。この画面では、暗い表示と下のタブバーを使わない（本番に近い白い画面で集中できるように。packages/ui/src/mobile.css）
    <div data-focus-screen>
      {/* 上の帯：残り時間・まだマークしていない空欄の数 */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span data-testid="open-count">まだマークしていない空欄 {open}</span>
        {remaining !== null && (
          <span className={`font-bold tabular-nums ${remaining < 300 ? "text-ng" : ""}`} role="timer" aria-label="残り時間">
            残り {formatClock(remaining)}
          </span>
        )}
      </div>

      {/* 問題の一覧：押すとその問題へ。全部マークした問題には「済」の印（色だけでなく文字でも示す） */}
      <nav aria-label="問題の一覧" className="mb-4">
        <ol className="flex flex-wrap gap-2">
          {questions.map((x, i) => {
            const done = x.blanks.every((b) => answers[x.id]?.[b.id]);
            return (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-current={i === index ? "step" : undefined}
                  className={`min-h-11 rounded-md border-2 px-3 text-sm ${i === index ? "border-navy font-bold" : "border-line"} ${
                    done ? "bg-navy/10" : "bg-white"
                  }`}
                >
                  {labels.get(x.id)}
                  {done && <span className="ml-1 text-xs text-ok">済</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* grid-cols-1 ＝ 1列の幅を画面の幅までにする（プログラムのような横に長い中身で、列が広がってはみ出さないように） */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（画面の端とカードの余白が重なり、問題文の幅が狭くなるため。2026-12-12） */}
        <Card as="section" aria-labelledby="q-title" className="max-sm:p-3" data-testid="question">
          <h2 id="q-title" className="section-title mb-1">
            {labels.get(q.id)}
            <span className="ml-2 text-sm font-normal text-sub">（配点 {q.points}）</span>
          </h2>
          <p className="mb-4 text-xs text-sub">
            分野 ({q.area}) {areaName(q.area)}
          </p>
          <QuestionView question={q} />
        </Card>

        {/* lg:sticky ＝ パソコンの幅では、問題文を下に読み進めても、解答欄が画面の上についてくる */}
        <div className="lg:sticky lg:top-4 lg:self-start">
          <AnswerSheet
            question={q}
            answers={answers[q.id] ?? {}}
            disabled={phase === "submitting"}
            onChange={(next) => setAnswers({ ...answers, [q.id]: next })}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setIndex(index - 1)} disabled={index === 0}>
              前の問題
            </Button>
            <Button variant="secondary" onClick={() => setIndex(index + 1)} disabled={index === questions.length - 1}>
              次の問題
            </Button>
            <Button onClick={() => setConfirming(true)} disabled={phase === "submitting"} className="ml-auto">
              {phase === "submitting" ? "採点しています…" : "提出する"}
            </Button>
          </div>
          {/* 提出の確認（ブラウザの確認ダイアログではなく、画面の中に出す） */}
          {confirming && (
            <Notice kind="warning" title="提出しますか？" className="mt-4" data-testid="confirm-submit">
              <p className="mb-3 text-sm">まだマークしていない空欄が {open} あります。提出すると、解答を変えられません。</p>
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
      </div>
    </div>
  );
}
