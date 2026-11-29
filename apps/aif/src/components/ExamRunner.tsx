"use client";
/*
  ================================================================
  ExamRunner：問題を始める → 解く → 提出する → 結果を見る、の流れ（模擬試験・分野別の練習で共通）
  ================================================================
  "use client" ＝ ブラウザで動く部品の印。選んだ答え・残り時間・今の問題の番号など、
  操作のたびに変わる値（状態）を持つので、ブラウザで動かす必要があります。

  ■ ログイン中とゲストで、呼ぶ先が違う（2026-11-29 MX-7 後半）
    ログイン中 … Lambda（src/lib/aif-backend.ts）。startAifSession で始め、解答を選ぶたびに saveAifSession で途中保存し、
                 submitAifAttempt で提出する。サーバーが採点して、結果を記録に残す。
    ゲスト     … サーバーアクション（src/app/actions.ts）。startGuestExam で始め、submitGuestExam で採点する。記録は残らない。
                 ゲストが解けるのは決まった回だけ（packages/aif-core/src/guest-access.ts）。範囲の外の回では、ログインの案内を出す
                 （本当に止めるのはサーバー側。画面の案内は、分かりやすくするためのもの）。

  ■ 正解はブラウザに先に来ない
    始めるときは「問題文だけ」が返ります。正解と解説は、提出したときの結果で初めて届きます（CLAUDE.md のルール1）。

  ■ 続きから再開（2026-11-29。ログイン中だけ）
    ログイン中は、途中の解答をサーバーに保存しています（saveAifSession）。開始画面を開いたとき、その回の解答中のセッション
    （締め切りの前のもの）があれば、サーバー（getAifResume）から途中の解答を受け取り、「続きから再開する」を出します。
    残り時間は、サーバーが始めたときに決めた終了時刻（deadline）から数えます（再開しても時間は延びない）。
    ゲストの途中の解答は保存しないので、ゲストは再開できません。
*/

import { domainName } from "@study-shiken/aif-core/domains";
import type { AnswerMap, GradedSet } from "@study-shiken/aif-core/grading";
import { LABELS, type Label, type PublicQuestion } from "@study-shiken/aif-core/types";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { startGuestExam, submitGuestExam } from "@/app/actions";
import { ResultView } from "@/components/ResultView";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { fetchResume, saveSession, startSession, submitAttempt, type ResumableSession } from "@/lib/aif-backend";
import { formatClock, remainingSeconds } from "@/lib/timer";
import { useAuthStatus } from "@/lib/use-auth-status";

/** 途中保存までの待ち時間（ミリ秒）。選ぶたびにすぐ送ると通信が多すぎるので、選び終わって少し待ってから送る */
const SAVE_DELAY_MS = 1500;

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
 * 解答済みの問題の解答だけを取り出す（数が足りない複数選択は、未解答として送る決まり）。
 *
 * @param questions 出題した問題
 * @param answers 今の選択
 */
function answeredOnly(questions: PublicQuestion[], answers: AnswerMap): AnswerMap {
  const sent: AnswerMap = {};
  for (const q of questions) if (isAnswered(q, answers[q.id])) sent[q.id] = answers[q.id];
  return sent;
}

/**
 * 出題の流れ。
 *
 * @param props.setId 回の ID
 * @param props.guestAllowed ログインしなくても解ける回か（画面の案内に使う。本当に止めるのはサーバー）
 * @param props.startLabel 開始ボタンの文字
 */
export function ExamRunner({
  setId,
  guestAllowed,
  startLabel,
}: {
  setId: string;
  guestAllowed: boolean;
  startLabel: string;
}) {
  const authStatus = useAuthStatus();
  const loginHref = `/login?next=${encodeURIComponent(`/sets/${setId}`)}`;
  const [phase, setPhase] = useState<Phase>("ready");
  const [error, setError] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false); //        サーバーに「ログインが必要」と言われたか
  const [sessionId, setSessionId] = useState<string | null>(null); // ログイン中のセッション（ゲストは null）
  const [saveFailed, setSaveFailed] = useState(false); //       途中保存に失敗したか（画面に知らせる）
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [marked, setMarked] = useState<Set<string>>(new Set()); // 見直しの印を付けた問題
  const [index, setIndex] = useState(0);
  const [endsAt, setEndsAt] = useState<number | null>(null); //   模擬試験の終わる時刻（練習は null）
  const [now, setNow] = useState(0); //                          残り時間の表示に使う「今の時刻」
  const [confirming, setConfirming] = useState(false); //        提出の確認を出しているか
  const [result, setResult] = useState<{ graded: GradedSet; saved: boolean; late: boolean } | null>(null);
  const [resumable, setResumable] = useState<ResumableSession | null>(null); // 続きから再開できるセッション
  const [resumeCheckedAt, setResumeCheckedAt] = useState(0); // 上を読み込んだ時刻（残り時間の表示に使う）

  /*
    ログイン中と分かったら、この回の続きから再開できるセッションがあるかを聞く。
    読み終わる前に画面を離れたら、結果を使わない（cancelled）
  */
  useEffect(() => {
    if (authStatus !== "authenticated") return;
    let cancelled = false;
    fetchResume(setId)
      .then((r) => {
        if (cancelled) return;
        // 描画の中で Date.now() を呼ぶと、描くたびに結果が変わってしまうので、読み込んだ時刻をここで決めておく
        setResumeCheckedAt(Date.now());
        setResumable(r);
      })
      .catch(() => {
        // 読めなくても、「最初から始める」はできるので、ここでは何も出さない
      });
    return () => {
      cancelled = true;
    };
  }, [authStatus, setId]);

  /**
   * 解答の画面を始める（最初からでも、再開でも同じ）。
   *
   * @param qs 問題文の並び
   * @param initial 最初の解答（再開なら途中の解答、最初からなら空）
   * @param deadline 終了の時刻（ミリ秒）。時間なしなら null
   */
  function enterSolving(qs: PublicQuestion[], initial: AnswerMap, deadline: number | null) {
    setQuestions(qs);
    setAnswers(initial);
    setMarked(new Set());
    // 再開のときは、まだ解いていない最初の問題を開く（なければ最初の問題）
    const firstOpen = qs.findIndex((q) => !isAnswered(q, initial[q.id]));
    setIndex(firstOpen === -1 ? 0 : firstOpen);
    setNow(Date.now());
    setEndsAt(deadline);
    setPhase("solving");
  }

  /** 「続きから再開する」：サーバーに保存してあった途中の解答と、終了時刻で再開する */
  function resume(r: ResumableSession) {
    setSessionId(r.sessionId);
    setResumable(null);
    enterSolving(r.questions, r.answers, r.deadline === null ? null : Date.parse(r.deadline));
  }

  /** 開始ボタン：ログイン中なら Lambda、ゲストならサーバーアクションで、その回の問題文を受け取る */
  async function begin() {
    setPhase("loading");
    setError("");
    setNeedsLogin(false);
    let started: { minutes: number | null; questions: PublicQuestion[]; deadline?: string | null };
    try {
      if (authStatus === "authenticated") {
        const s = await startSession(setId);
        setSessionId(s.sessionId);
        setResumable(null);
        started = s;
      } else {
        const g = await startGuestExam(setId);
        if (!g.ok) {
          setError(g.message);
          setNeedsLogin(!!g.needsLogin);
          setPhase("ready");
          return;
        }
        setSessionId(null);
        started = g;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "始められませんでした。");
      setPhase("ready");
      return;
    }
    /*
      終了の時刻：ログイン中はサーバーが決めた deadline、ゲストは今から制限時間のあと
      （ログイン中にサーバーの時刻を使うのは、再開したときと同じ数え方にそろえるため）
    */
    const deadline = started.deadline
      ? Date.parse(started.deadline)
      : started.minutes === null
        ? null
        : Date.now() + started.minutes * 60_000;
    enterSolving(started.questions, {}, deadline);
  }

  /**
   * 提出する。複数選択で数が足りない問題は、未解答として送る（ちょうどの数を選ぶまで解答にならない決まり）。
   */
  async function submit() {
    setPhase("submitting");
    setConfirming(false);
    // 待っている途中保存は取りやめる（提出で、今の解答をまとめて送るため）
    if (saveTimer.current) clearTimeout(saveTimer.current);
    const sent = answeredOnly(questions, answers);
    try {
      if (sessionId) {
        const r = await submitAttempt(sessionId, sent);
        setResult({ graded: r, saved: true, late: r.late });
      } else {
        const g = await submitGuestExam(setId, sent);
        if (!g.ok) throw new Error(g.message);
        setResult({ graded: g, saved: false, late: false });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "提出できませんでした。もう一度お試しください。");
      setPhase("solving");
      return;
    }
    setPhase("result");
    window.scrollTo({ top: 0 });
  }

  /**
   * 解答を変えたときに呼ぶ。ログイン中は、少し待ってからサーバーに途中保存する
   * （時間切れの自動提出が間に合わなかったときでも、ここまでの解答で採点されるように）。
   *
   * @param next 変えたあとの解答
   */
  function changeAnswers(next: AnswerMap) {
    setAnswers(next);
    if (!sessionId) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveSession(sessionId, answeredOnly(questions, next))
        .then(() => setSaveFailed(false))
        .catch(() => setSaveFailed(true));
    }, SAVE_DELAY_MS);
  }

  // 部品が消えるとき（別の画面へ移るとき）は、待っている途中保存を止める
  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
  }, []);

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
    return (
      <ResultView
        result={result.graded}
        questions={questions}
        onRestart={() => setPhase("ready")}
        saved={result.saved}
        late={result.late}
        loginHref={loginHref}
      />
    );
  }

  if (phase === "ready" || phase === "loading") {
    // ゲストが、ログインの要る回を開いたとき（またはサーバーにそう言われたとき）は、開始ボタンのかわりにログインの案内
    const locked = authStatus === "unauthenticated" && (!guestAllowed || needsLogin);
    if (locked) {
      return (
        <Notice kind="info" title="この回は、ログインすると解けます" data-testid="login-required">
          <p className="mb-3">登録は無料です。ログインすると、すべての回を解けて、結果が記録に残ります。</p>
          <LinkButton href={loginHref}>ログイン・新規登録</LinkButton>
        </Notice>
      );
    }
    return (
      <div>
        {error && (
          <Notice kind="warning" title="始められませんでした" className="mb-4" data-testid="start-error">
            <p>{error}</p>
          </Notice>
        )}
        {resumable && authStatus === "authenticated" && (
          <Notice kind="info" title="解答の途中の回があります" className="mb-4" data-testid="resume">
            <p className="mb-3 text-sm">
              解答済み {resumable.questions.filter((q) => isAnswered(q, resumable.answers[q.id])).length} /{" "}
              {resumable.questions.length} 問
              {resumable.deadline &&
                `・残り ${formatClock(remainingSeconds(Date.parse(resumable.deadline), resumeCheckedAt))}`}
              。続きから解けます（「最初から始める」を押すと、新しく始めます）。
            </p>
            <Button onClick={() => resume(resumable)}>続きから再開する</Button>
          </Notice>
        )}
        <Button
          size="lg"
          variant={resumable && authStatus === "authenticated" ? "secondary" : "primary"}
          onClick={() => void begin()}
          // ログイン状態を確かめている間は押せない（ゲストとして始めてしまい、記録が残らないのを防ぐ）
          disabled={phase === "loading" || authStatus === "configuring"}
          className="w-full sm:w-auto"
        >
          {phase === "loading" ? "準備しています…" : resumable && authStatus === "authenticated" ? "最初から始める" : startLabel}
        </Button>
        <p className="mt-3 text-sm text-sub" data-testid="record-note">
          {authStatus === "authenticated" ? (
            "ログイン中です。結果は記録に残ります。"
          ) : authStatus === "unauthenticated" ? (
            <>
              ログインしないで解くと、結果は記録に残りません。{" "}
              <a href={loginHref} className="font-bold text-navy underline underline-offset-4">
                ログインして解く
              </a>
            </>
          ) : (
            "ログインの状態を確かめています…"
          )}
        </p>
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
    changeAnswers({ ...answers, [q.id]: next });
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
        {saveFailed && (
          <p className="mt-3 text-sm text-ng" role="status">
            途中の解答を保存できませんでした（通信の状態を確かめてください）。提出すれば、今の解答で採点されます。
          </p>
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
