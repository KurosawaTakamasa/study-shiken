"use client";
/*
  ================================================================
  ExamScreen：解答画面の本体（CBT 風）
  ================================================================
  docs/spec/03-features.md 2-2 の機能をまとめて持つ部品です。

    - 問題の表示（QuestionView）、解答ボタン（ア・イ…）、見直しチェック、前へ／次へ
    - 問題番号の一覧（スマホでは開閉式）
    - 文字の大きさのスライダー
    - 残り時間（終了時刻から計算）と、時間切れの自動提出
    - 解答終了の確認、中断の確認
    - 途中保存と再開、ページを離れるときの確認

  途中保存の保存先と採点の API は、ゲストとログインユーザーで違います。
  その違いは src/lib/exam-backend.ts にまとめてあり、この部品は backend.save / backend.submit を呼ぶだけです。

  "use client" にしているのは、ボタン操作・タイマー・保存など、ブラウザでしかできないことを扱うためです。

  ■ 正解・解説について
  この画面がサーバーから受け取るのは、問題本文（getSet）だけです。
  正解・解説は、提出して採点が終わったときに初めて受け取ります（submitAttempt / submitGuestAttempt）。
  （CLAUDE.md の「絶対に守るルール」1）
*/

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  flaggedNumbers,
  isTimeUp,
  remainingMs,
  unansweredNumbers,
  type ExamSession,
} from "../../../../shared/exam-session";
import { CHOICES, type Choice } from "../../../../shared/types/question";
import { ConfirmDialog } from "@/components/exam/ConfirmDialog";
import { FontScaleSlider } from "@/components/exam/FontScaleSlider";
import { QuestionNav } from "@/components/exam/QuestionNav";
import { Timer } from "@/components/exam/Timer";
import { QuestionView } from "@/components/question/QuestionView";
import { loadExam, type ExamBackend } from "@/lib/exam-backend";
import { loadFontScale, saveFontScale } from "@/lib/guest-storage";
import type { ExamSetForClient } from "@/types/exam";

/**
 * 画面の段階。
 *   loading    … 問題を読み込み中
 *   ready      … 解答中
 *   submitting … 提出（採点）中
 *   not-found  … このセッションが見つからない（提出済み・別のブラウザ・他人のもの）
 *   error      … 読み込み・提出に失敗した
 */
type Phase = "loading" | "ready" | "submitting" | "not-found" | "error";

/** 開いている確認ダイアログ（なければ null） */
type DialogKind = "finish" | "suspend" | null;

/** 解答画面。URL の [sessionId] の部分は useParams で読む */
export function ExamScreen() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const router = useRouter();

  const [session, setSession] = useState<ExamSession | null>(null);
  const [examSet, setExamSet] = useState<ExamSetForClient | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [saveWarning, setSaveWarning] = useState(""); // 途中保存に失敗したときの注意（ログインユーザー）
  const [now, setNow] = useState(() => Date.now()); // 今の時刻。1秒ごとに更新して、残り時間を計算し直す
  const [fontScale, setFontScale] = useState(100);
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [navOpen, setNavOpen] = useState(false); // スマホで問題一覧を開いているか

  /*
    useRef の値は、変えても画面を描き直さない「メモ」です。
    タイマー（setInterval）の中の関数は、作られたときの値を覚えたままになるので、
    最新のセッションや「提出中かどうか」は、ref を通して読みます。
  */
  const sessionRef = useRef<ExamSession | null>(null);
  const backendRef = useRef<ExamBackend | null>(null); // 保存先（ゲスト用かログインユーザー用か）
  const submittingRef = useRef(false); // 二重に提出しないための印

  /**
   * 解答を提出して採点を受け、結果画面へ移動する。
   *
   * @param s 提出するセッション
   */
  async function submit(s: ExamSession) {
    const backend = backendRef.current;
    if (!backend || submittingRef.current) return; // すでに提出中なら何もしない（時間切れとボタンが重なった場合など）
    submittingRef.current = true;
    setDialog(null);
    setPhase("submitting");
    try {
      const url = await backend.submit(s);
      // replace ＝ 履歴を置き換えて移動する。結果画面から「戻る」で解答画面に戻らないようにするため
      router.replace(url);
    } catch (e) {
      submittingRef.current = false;
      setErrorMessage(
        `提出できませんでした（${(e as Error).message}）。通信の状態を確かめて、もう一度お試しください。`,
      );
      setPhase("error");
    }
  }

  /*
    ① 最初の読み込み：セッション（このブラウザか、サーバー）を確かめ、問題本文を受け取る。
    useEffect ＝ 画面を表示したあとに動かす処理を書く場所。[] の中の値が変わったときに、もう一度動く。
  */
  useEffect(() => {
    let cancelled = false; // 画面を離れたあとに結果が届いても、使わないようにする印
    loadExam(sessionId, (message) => setSaveWarning(`途中保存できませんでした：${message}`))
      .then((loaded) => {
        if (cancelled) return;
        if (loaded.status !== "ok") {
          setPhase("not-found");
          return;
        }
        const { session: s, set, backend } = loaded;
        if (set.bodies.length !== s.answers.length) {
          setErrorMessage("このセットは読み込めませんでした。セットの一覧から選び直してください。");
          setPhase("error");
          return;
        }
        sessionRef.current = s;
        backendRef.current = backend;
        setSession(s);
        setExamSet(set);
        setFontScale(loadFontScale());
        // 閉じていた間に時間切れになっていたら、保存済みの解答でそのまま提出する（03-features.md 2-2）
        if (isTimeUp(s.deadline, Date.now())) {
          void submit(s);
        } else {
          setPhase("ready");
        }
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setErrorMessage(`問題を読み込めませんでした（${(e as Error).message}）。`);
        setPhase("error");
      });
    // 後片付けの関数：画面を離れるときに呼ばれる
    return () => {
      cancelled = true;
    };
    // submit は毎回作り直される関数なので、ここでは依存に入れない（最初の1回だけ動かしたい）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  /*
    ② タイマー：1秒ごとに今の時刻を更新し、時間切れなら自動で提出する。
    残り時間は「1秒ずつ減らす」のではなく「終了時刻 − 今の時刻」で毎回計算するので、
    タブが裏に回ってタイマーが間引かれても、表示がずれません。
  */
  useEffect(() => {
    if (phase !== "ready" || !examSet) return;
    const timer = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      const s = sessionRef.current;
      if (s && isTimeUp(s.deadline, t)) void submit(s);
    }, 1000);
    return () => window.clearInterval(timer); // 画面を離れたら、タイマーを止める
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, examSet]);

  /*
    ③ ページを離れるときの確認（タブを閉じる・再読み込み・別のサイトへ移動）。
    beforeunload ＝ ページを離れる直前にブラウザが出す合図。preventDefault すると、確認の画面が出ます。
    （確認の文章はブラウザが決めたものになり、こちらでは変えられません）
  */
  useEffect(() => {
    if (phase !== "ready") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = ""; // 古いブラウザ向けの書き方
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [phase]);

  /**
   * セッションを変えて、画面の状態を更新し、保存先にも保存する。
   * 解答・見直しチェック・今の問題が変わるたびに保存するので、いつ閉じても続きから再開できます。
   *
   * @param change 今のセッションから、新しいセッションを作る関数
   */
  function update(change: (s: ExamSession) => ExamSession) {
    const s = sessionRef.current;
    if (!s || phase !== "ready") return;
    const next = change(s);
    sessionRef.current = next;
    setSession(next);
    backendRef.current?.save(next);
  }

  // ---------------------------------------------------------------
  // 表示
  // ---------------------------------------------------------------

  if (phase === "not-found") {
    return (
      <Message>
        <p className="mb-4">解答中のセッションが見つかりませんでした。提出済みか、別のブラウザで始めたか、ログインが切れている可能性があります。</p>
        <Link href="/mock" className="text-navy underline">
          セットの一覧へ
        </Link>
      </Message>
    );
  }
  if (phase === "error") {
    return (
      <Message>
        <p className="mb-4 text-ng" role="alert">
          {errorMessage}
        </p>
        {session && examSet ? (
          <button
            type="button"
            onClick={() => void submit(session)}
            className="rounded bg-navy px-4 py-2 font-bold text-white"
          >
            もう一度提出する
          </button>
        ) : (
          <Link href="/mock" className="text-navy underline">
            セットの一覧へ
          </Link>
        )}
      </Message>
    );
  }
  if (phase === "submitting") {
    return (
      <Message>
        <p role="status">採点しています…</p>
      </Message>
    );
  }
  if (phase === "loading" || !session || !examSet) {
    return (
      <Message>
        <p>読み込んでいます…</p>
      </Message>
    );
  }

  const { current, answers, flags } = session;
  const body = examSet.bodies[current];
  const total = examSet.bodies.length;
  const choices: Choice[] = CHOICES.slice(0, body.optionCount);
  const unanswered = unansweredNumbers(answers);
  const flagged = flaggedNumbers(flags);

  /** 問題を移動する（一覧で選んだときは、スマホの一覧を閉じる） */
  const goTo = (i: number) => {
    update((s) => ({ ...s, current: i }));
    setNavOpen(false);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* 上部の帯：セット名・問題番号・残り時間・文字の大きさ・終了と中断 */}
      <header className="sticky top-0 z-10 bg-navy text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2">
          <p className="font-bold">
            {examSet.title}
            <span className="ml-2 font-normal">
              問{current + 1} / {total}
            </span>
          </p>
          <Timer remaining={remainingMs(session.deadline, now)} />
          <FontScaleSlider
            value={fontScale}
            onChange={(v) => {
              setFontScale(v);
              saveFontScale(v);
            }}
          />
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              onClick={() => setNavOpen((o) => !o)}
              aria-expanded={navOpen}
              aria-controls="question-nav"
              className="rounded border border-white/60 px-3 py-1 text-sm lg:hidden"
            >
              問題一覧
            </button>
            <button
              type="button"
              onClick={() => setDialog("suspend")}
              className="rounded border border-white/60 px-3 py-1 text-sm"
            >
              中断
            </button>
            <button
              type="button"
              onClick={() => setDialog("finish")}
              className="rounded bg-white px-3 py-1 text-sm font-bold text-navy"
            >
              解答終了
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-4 px-3 py-4">
        {/*
          問題番号の一覧。大きい画面（lg 以上）では左に常に出し、
          スマホでは「問題一覧」ボタンで開閉します（hidden ＝ 隠す、lg:block ＝ 大きい画面では出す）。
        */}
        <aside
          id="question-nav"
          className={`${navOpen ? "fixed inset-x-3 top-28 z-20 block rounded-md border border-line shadow-lg" : "hidden"} bg-paper p-3 lg:static lg:block lg:w-60 lg:shrink-0 lg:self-start lg:shadow-none`}
        >
          <QuestionNav answers={answers} flags={flags} current={current} onSelect={goTo} />
        </aside>

        <main className="min-w-0 flex-1">
          {saveWarning && (
            // 途中保存の失敗は、解答を続けられるように、画面の上に小さく知らせるだけにする
            <p className="mb-3 rounded border border-ng bg-red-50 px-3 py-2 text-sm text-ng" role="alert">
              {saveWarning}
            </p>
          )}
          <article className="mb-4 rounded-md border border-line bg-paper p-4 sm:p-6" data-question-id={body.id}>
            <QuestionView question={body} number={current + 1} fontScale={fontScale} />
          </article>

          {/* 解答ボタン。押した記号が選ばれ、別の記号を押せば選び直せる */}
          <section aria-label="解答" className="mb-4 rounded-md border border-line bg-paper p-3">
            <p className="mb-2 text-sm font-bold">
              解答
              <span className="ml-2 font-normal text-sub">（選択中：{answers[current] ?? "なし"}）</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {choices.map((c) => {
                const selected = answers[current] === c;
                return (
                  <button
                    key={c}
                    type="button"
                    // aria-pressed ＝ 「押された状態か」を読み上げソフトに伝える属性
                    aria-pressed={selected}
                    onClick={() =>
                      update((s) => ({ ...s, answers: s.answers.map((a, i) => (i === s.current ? c : a)) }))
                    }
                    className={`h-11 min-w-11 rounded border-2 px-3 text-lg font-bold ${
                      selected ? "border-sel bg-sel text-white" : "border-line bg-white hover:border-sel"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 見直しチェックと、前へ／次へ */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              aria-pressed={flags[current]}
              onClick={() =>
                update((s) => ({ ...s, flags: s.flags.map((f, i) => (i === s.current ? !f : f)) }))
              }
              className={`rounded border-2 px-3 py-2 text-sm ${
                flags[current] ? "border-accent bg-orange-50 font-bold" : "border-line bg-white"
              }`}
            >
              {flags[current] ? "⚑ 見直しチェックを外す" : "⚑ 見直しチェックを付ける"}
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => goTo(current - 1)}
                disabled={current === 0}
                className="rounded border border-line bg-white px-4 py-2 disabled:opacity-40"
              >
                ← 前へ
              </button>
              <button
                type="button"
                onClick={() => goTo(current + 1)}
                disabled={current === total - 1}
                className="rounded border border-line bg-white px-4 py-2 disabled:opacity-40"
              >
                次へ →
              </button>
            </div>
          </div>
        </main>
      </div>

      {/* 解答終了の確認：未解答と見直しチェックの問題番号を示す */}
      <ConfirmDialog
        open={dialog === "finish"}
        title="解答を終了しますか？"
        confirmLabel="提出する"
        cancelLabel="解答に戻る"
        onConfirm={() => void submit(session)}
        onCancel={() => setDialog(null)}
      >
        <p className="mb-2">提出すると、解答は変えられません。</p>
        <p>未解答：{unanswered.length > 0 ? unanswered.map((n) => `問${n}`).join("、") : "なし"}</p>
        <p>見直しチェック：{flagged.length > 0 ? flagged.map((n) => `問${n}`).join("、") : "なし"}</p>
      </ConfirmDialog>

      {/* 中断の確認。途中の解答は保存したままにし、開始画面から再開できるようにする */}
      <ConfirmDialog
        open={dialog === "suspend"}
        title="中断しますか？"
        confirmLabel="中断する"
        cancelLabel="解答に戻る"
        onConfirm={() => router.push(examSet?.mode === "practice" ? "/practice" : "/mock")}
        onCancel={() => setDialog(null)}
      >
        <p>
          途中の解答は保存されます。同じセットの開始画面から再開できます。
          {session.deadline !== null && "ただし、中断している間も残り時間は減ります。"}
        </p>
      </ConfirmDialog>
    </div>
  );
}

/** 読み込み中・エラーなどの短いメッセージを、画面の中央に出す */
function Message({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-xl px-4 py-16 text-center">{children}</div>;
}
