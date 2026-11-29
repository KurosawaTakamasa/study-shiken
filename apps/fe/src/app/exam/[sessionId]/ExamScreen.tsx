"use client";
/*
  ================================================================
  ExamScreen：解答画面の本体（CBT 風）
  ================================================================
  docs/spec/03-features.md 2-2 の機能をまとめて持つ部品です。

    - 問題の表示（QuestionView）、解答ボタン（ア・イ…）、見直しチェック、前へ／次へ
    - 問題番号の一覧（スマホでは開閉式）
    - 文字の大きさのスライダー、白黒反転、問題文と解答の欄の幅の変更（M5。本番の CBT に合わせた）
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

import { useLeaveGuard } from "@study-shiken/ui/leave-guard";

import {
  flaggedNumbers,
  isTimeUp,
  remainingMs,
  toggleAnswer,
  unansweredNumbers,
  type ExamSession,
} from "../../../../shared/exam-session";
import { CHOICES, type Choice } from "../../../../shared/types/question";
import { ConfirmDialog } from "@/components/exam/ConfirmDialog";
import { FontScaleSlider } from "@/components/exam/FontScaleSlider";
import { PaneResizer } from "@/components/exam/PaneResizer";
import { QuestionNav } from "@/components/exam/QuestionNav";
import { Timer } from "@/components/exam/Timer";
import { QuestionView } from "@/components/question/QuestionView";
import { Button } from "@/components/ui/Button";
import { loadExam, type ExamBackend } from "@/lib/exam-backend";
import { useAnswerPaneWidth, useInvertColors } from "@/lib/exam-display";
import { useFontScale } from "@/lib/font-scale";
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
  /*
    文字の大きさ。useFontScale は [今の大きさ, 変える関数] を返すフック（src/lib/font-scale.ts）で、
    読み込み（localStorage・ログイン中ならサーバーの設定）と保存は、その中でまとめて行います。
    1問ずつモード・結果画面とも同じフックを使うので、どの画面でも同じ大きさで表示されます。
  */
  const [fontScale, setFontScale] = useFontScale();
  // 白黒反転と、解答の欄の幅（どちらも、このブラウザの localStorage に保存する。src/lib/exam-display.ts）
  const [inverted, setInverted] = useInvertColors();
  const [answerWidth, setAnswerWidth] = useAnswerPaneWidth();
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
  const navRef = useRef<HTMLElement>(null); // 問題番号の一覧（<aside>）
  const navToggleRef = useRef<HTMLButtonElement>(null); // スマホで一覧を開閉する「問題一覧」ボタン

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
    ③ ページを離れるときの確認（タブを閉じる・再読み込み・別のサイトへ移動・引っぱって更新）。
    useLeaveGuard（packages/ui/src/leave-guard.ts）が、解答中のあいだだけ「途中です」の印を立てます。
      - ブラウザの再読み込みボタンなど … beforeunload（ページを離れる直前にブラウザが出す合図）で、ブラウザの確認を出す
      - スマホで上へ引っぱって更新     … 画面の中の確認ダイアログ（PullToRefresh）に、下の文を出す
    2026-11-30 までは、ここに beforeunload を直接書いていました。引っぱって更新の確認で「更新する」を選んだあとに、
    ブラウザの確認まで重ねて出ないよう、beforeunload の扱いは leave-guard.ts の1か所にまとめました。
    文の中身：解答はこまめに保存している（ゲストはこのブラウザ、ログイン中はサーバー。src/lib/exam-backend.ts）ので、
    読み込み直しても続きから解けます。残り時間は終了時刻から数えるので、読み込み直すあいだも進みます。
  */
  useLeaveGuard(
    phase === "ready",
    "解答はこまめに保存しているので、読み込み直しても続きから解けます。ただし、読み込み直すあいだも残り時間は進みます。通信の状態によっては、最後に選んだ答えが保存されていないことがあります。",
  );

  /*
    ④ スマホで問題一覧を開いたら、今の問題の番号にフォーカスを移す。
    キーボードや読み上げソフトで操作している人が、開いた一覧の中をすぐに Tab で動けるようにするためです。
  */
  useEffect(() => {
    if (!navOpen) return;
    navRef.current?.querySelector<HTMLButtonElement>('[aria-current="step"]')?.focus();
  }, [navOpen]);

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
          <Button onClick={() => void submit(session)}>もう一度提出する</Button>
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

  /*
    画面の配置は、本番の CBT（IPA が公開している受験者向けチュートリアル）の考え方に合わせています。
      上の帯 … 試験の名前・何問目か（左）、残り時間・中断・解答終了（右）
      中央   … 問題文（上に文字の大きさのスライダー）。大きい画面では、右に解答ボタンの欄
      下の帯 … 前へ・次へ（右下）。スマホでは「問題一覧」も（本番の「解答状況」と同じく左下）
      左     … 問題番号の一覧（大きい画面では常に表示。本番では「解答状況」ボタンで開く一覧）
    ボタンの名前は本番と少し違います（「解答終了」「見直しチェック」など）。この画面の決まり（テストが見ている名前）を優先しています。
  */
  return (
    <div className="flex min-h-screen flex-col">
      {/*
        ===== 上部の帯：セット名・問題番号（左）、残り時間・中断・解答終了（右） =====
        スマホ（640px 未満）では、帯が2段（高さ 約110px）になって問題文の見える範囲が狭かったので、1段にまとめる（2026-11-29）。
          ・折り返さない（max-sm:flex-nowrap）。ボタンと残り時間の左右の余白・すき間を少し詰める
          ・残り時間は「残り 99:59」と短く出す（Timer.tsx）
          ・セット名（h1）は入りきらない分を「…」で省く（truncate）。何問目かは大きく出したまま
          ・ホーム画面から開いたとき（PWA）に、iPhone の上の切り欠きに重ならないよう、その分だけ上を空ける
            （env(safe-area-inset-top)。切り欠きのない画面では 0。layout.tsx の viewportFit の説明）
      */}
      <header className="sticky top-0 z-10 bg-navy text-white shadow-md max-sm:pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2 max-sm:flex-nowrap max-sm:gap-x-2">
          <div className="min-w-0">
            {/* 画面の一番大きな見出し（h1）はセット名。読み上げソフトで「何の画面か」が最初に分かるように */}
            <h1 className="truncate text-xs font-normal sm:text-sm">{examSet.title}</h1>
            <p className="text-lg font-bold tabular-nums">
              問{current + 1} / {total}
            </p>
          </div>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2 max-sm:shrink-0 max-sm:flex-nowrap max-sm:gap-1.5">
            <Timer remaining={remainingMs(session.deadline, now)} />
            <button type="button" onClick={() => setDialog("suspend")} className={headerButton("outline")}>
              中断
            </button>
            {/* 試験を終える操作。本番の CBT と同じく、右上に置き、ほかのボタンより目立たせる */}
            <button type="button" onClick={() => setDialog("finish")} className={headerButton("solid")}>
              解答終了
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-4 px-3 py-4">
        {/*
          問題番号の一覧。大きい画面（lg 以上）では左に常に出し、
          スマホでは下の帯の「問題一覧」ボタンで開閉します（hidden ＝ 隠す、lg:block ＝ 大きい画面では出す）。
          スマホで開いたときは、画面の下のほうに重ねて出します（fixed ＝ 画面に固定して重ねる）。
          下の帯の上に出すため、下から 5rem（80px）に、iPhone のホームバーの分（env(safe-area-inset-bottom)）を足した位置に置きます。
          Esc キーでも閉じられるようにしています（キーボードだけで操作する人のため）。
        */}
        <aside
          id="question-nav"
          ref={navRef}
          onKeyDown={(e) => {
            if (e.key === "Escape" && navOpen) {
              setNavOpen(false);
              navToggleRef.current?.focus(); // 閉じたら、開いたボタンにフォーカスを戻す（どこにいるか分からなくならないように）
            }
          }}
          className={`${
            navOpen
              ? "fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 block max-h-[70vh] overflow-y-auto rounded-md border border-line shadow-xl"
              : "hidden"
          } bg-paper p-3 lg:static lg:block lg:max-h-none lg:w-60 lg:shrink-0 lg:self-start lg:overflow-visible lg:rounded-md lg:border lg:shadow-none`}
        >
          {/* 大きい画面では、問題文を下までスクロールしても一覧が見えるように、上に貼り付ける（sticky） */}
          <div className="lg:sticky lg:top-24">
            <QuestionNav answers={answers} flags={flags} current={current} onSelect={goTo} />
            <button
              type="button"
              onClick={() => {
                setNavOpen(false);
                navToggleRef.current?.focus();
              }}
              className={`${CBT_BUTTON} mt-3 w-full border-line bg-white text-ink lg:hidden`}
            >
              閉じる
            </button>
          </div>
        </aside>

        {/*
          白黒反転：問題文と解答の欄を、黒い背景に白い文字で表示する（本番の CBT の「白黒反転」）。
          invert ＝ 色を反転する CSS のフィルター。hue-rotate-180 ＝ 色合いを半周回す。
          2つを重ねると、白と黒は入れ替わり、青やオレンジなどの色合いはほぼ元のまま残ります
          （反転だけだと、選んだ解答の青が黄色に、見直しチェックのオレンジが青になってしまうため）。
          図や表も同じフィルターで反転されるので、問題ごとに色を用意しなくて済みます。
        */}
        <main
          data-testid="exam-main"
          className={`min-w-0 flex-1 lg:flex lg:items-start lg:gap-1 ${inverted ? "invert hue-rotate-180" : ""}`}
        >
          {/* ===== 問題文の欄 ===== */}
          <div className="min-w-0 flex-1">
            {saveWarning && (
              // 途中保存の失敗は、解答を続けられるように、画面の上に小さく知らせるだけにする
              <p className="mb-3 rounded border border-ng bg-red-50 px-3 py-2 text-sm text-ng" role="alert">
                {saveWarning}
              </p>
            )}
            <article className="rounded-md border border-line bg-paper" data-question-id={body.id}>
              {/* 本番の CBT と同じく、問題文の欄の上に「文字の大きさ」のスライダーを置く */}
              <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 border-b border-line bg-bg/60 px-3 py-1.5">
                {/* 白黒反転の入・切。aria-pressed ＝「押された状態か」を読み上げソフトに伝える属性 */}
                <button
                  type="button"
                  aria-pressed={inverted}
                  onClick={() => setInverted(!inverted)}
                  className={`${CBT_BUTTON} min-h-9 border-navy text-sm ${
                    inverted ? "bg-navy text-white" : "bg-white text-navy"
                  }`}
                >
                  {inverted ? "◐ 白黒反転：入" : "◐ 白黒反転：切"}
                </button>
                <FontScaleSlider value={fontScale} onChange={setFontScale} tone="light" />
              </div>
              {/* 問題用紙らしく、行の間を少し広めに取って読みやすくする */}
              <div className="p-4 leading-relaxed sm:p-6">
                <QuestionView question={body} number={current + 1} fontScale={fontScale} />
              </div>
            </article>
          </div>

          {/* 問題文の欄と解答の欄の境目。ドラッグ（または ← → キー）で解答の欄の幅を変える（大きい画面だけ） */}
          <PaneResizer width={answerWidth} onChange={setAnswerWidth} />

          {/*
            ===== 解答の欄 =====
            本番の CBT では、問題文の右に、選択肢の記号のボタンが縦に並びます。
            大きい画面ではそれに合わせて右に縦に並べ、スマホでは問題文の下に横に並べます。
            sticky で上に貼り付けるので、長い問題文を下まで読んでも、解答ボタンが見えたままになります。
          */}
          <section
            aria-labelledby="answer-title"
            /*
              大きい画面での幅は、境目で決めた値（answerWidth）を使う。
              Tailwind のクラスは前もって決めた値しか書けないので、CSS の変数（--answer-w）に入れて、
              lg:w-(--answer-w)（＝ 大きい画面では width: var(--answer-w)）で読む。スマホでは使わない。
            */
            style={{ "--answer-w": `${answerWidth}px` } as React.CSSProperties}
            className="mt-4 rounded-md border border-line bg-paper p-3 lg:sticky lg:top-24 lg:mt-0 lg:w-(--answer-w) lg:shrink-0"
          >
            <h2 id="answer-title" className="font-bold text-navy">
              問{current + 1} の解答
            </h2>
            <p className="mb-1 text-sm text-ink">
              選択中：<span className="font-bold">{answers[current] ?? "なし"}</span>
              {flags[current] && <span className="block font-bold sm:ml-2 sm:inline lg:ml-0 lg:block">⚑ 見直しチェックあり</span>}
            </p>

            {/* 本番の CBT と同じく、同じボタンをもう一度押すと未解答に戻る。そのことを短く書いておく */}
            <p className="mb-2 text-xs text-sub">選んだ記号をもう一度押すと、選択を取り消せます。</p>

            {/*
              解答ボタン。押した記号が選ばれ、別の記号を押せば選び直せる。
              選んでいる記号をもう一度押すと、未解答に戻る（shared/exam-session.ts の toggleAnswer）
            */}
            <div className="mb-3 grid grid-cols-4 gap-2 lg:grid-cols-1">
              {choices.map((c) => {
                const selected = answers[current] === c;
                return (
                  <button
                    key={c}
                    type="button"
                    // aria-pressed ＝ 「押された状態か」を読み上げソフトに伝える属性
                    aria-pressed={selected}
                    onClick={() => update((s) => ({ ...s, answers: toggleAnswer(s.answers, s.current, c) }))}
                    className={`${CBT_BUTTON} min-h-12 text-xl ${
                      selected
                        ? "border-sel bg-sel text-white"
                        : "border-line bg-white text-ink hover:border-sel hover:bg-blue-50"
                    }`}
                  >
                    {/* 選んだボタンには「●」も付ける（色だけで伝えないため）。読み上げでは aria-pressed で伝わるので隠す */}
                    {selected && (
                      <span aria-hidden className="mr-1 text-sm">
                        ●
                      </span>
                    )}
                    {c}
                  </button>
                );
              })}
            </div>

            {/* 見直しチェック（付箋）。本番の「後で見直す」にあたる。押すたびに付ける・外すが切り替わる */}
            <button
              type="button"
              aria-pressed={flags[current]}
              onClick={() =>
                update((s) => ({ ...s, flags: s.flags.map((f, i) => (i === s.current ? !f : f)) }))
              }
              className={`${CBT_BUTTON} w-full text-sm ${
                flags[current] ? "border-accent bg-orange-50 text-ink" : "border-line bg-white text-ink hover:border-accent"
              }`}
            >
              {flags[current] ? "⚑ 見直しチェックを外す" : "⚑ 見直しチェックを付ける"}
            </button>
          </section>
        </main>
      </div>

      {/*
        ===== 下の帯：問題一覧（スマホ）、前へ・次へ =====
        スマホ（640px 未満）では、3つのボタンを帯の幅いっぱいに同じ幅で並べ、高さも 48px にして、親指で押しやすくする（2026-11-29）。
        ホーム画面から開いたとき（PWA）は、iPhone の画面の下のホームバーに重ならないよう、その分だけ下を空ける
        （env(safe-area-inset-bottom)。ホームバーのない画面や PC では 0。layout.tsx の viewportFit の説明）。
      */}
      <div className="sticky bottom-0 z-10 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_6px_rgba(0,0,0,0.08)]">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2">
          <button
            type="button"
            ref={navToggleRef}
            onClick={() => setNavOpen((o) => !o)}
            aria-expanded={navOpen}
            aria-controls="question-nav"
            className={`${CBT_BUTTON} border-navy bg-white text-navy max-sm:min-h-12 max-sm:flex-1 max-sm:px-2 lg:hidden`}
          >
            問題一覧
          </button>
          <div className="ml-auto flex gap-2 max-sm:flex-[2]">
            <button
              type="button"
              onClick={() => goTo(current - 1)}
              disabled={current === 0}
              className={`${CBT_BUTTON} border-navy bg-white px-4 text-navy max-sm:min-h-12 max-sm:flex-1 max-sm:px-2`}
            >
              ← 前へ
            </button>
            <button
              type="button"
              onClick={() => goTo(current + 1)}
              disabled={current === total - 1}
              className={`${CBT_BUTTON} border-navy bg-navy px-4 text-white hover:bg-navy2 max-sm:min-h-12 max-sm:flex-1 max-sm:px-2`}
            >
              次へ →
            </button>
          </div>
        </div>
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

/*
  解答画面のボタンに共通する見た目。
  解答画面は本番の CBT らしさを優先するため、共通の Button 部品ではなく、ここで決めた形を使います
  （四角に近い角・太めの枠・押しやすい高さ 44px 以上）。
  focus-visible ＝ キーボード（Tab）で選んだときだけ出る枠。マウスで押したときは出ないので、見た目のじゃまになりません。
*/
const CBT_BUTTON =
  "inline-flex min-h-11 items-center justify-center rounded-md border-2 px-3 font-bold " +
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel " +
  "disabled:cursor-not-allowed disabled:opacity-40";

/**
 * 上の帯（紺色）に置くボタンの見た目。
 * 背景が紺色なので、キーボードで選んだときの枠は白にする（青い枠だと見えないため）。
 *
 * @param kind "outline"＝白い枠だけ（中断）、"solid"＝白く塗る（解答終了。目立たせたい操作）
 * @returns クラスの文字列
 */
function headerButton(kind: "outline" | "solid"): string {
  // max-sm:px-2.5 ＝ スマホでは左右の余白を少し詰めて、上の帯を1段に収める（ExamScreen の上の帯の説明）
  const base =
    "inline-flex min-h-11 items-center rounded-md px-3 text-sm font-bold whitespace-nowrap max-sm:px-2.5 " +
    "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";
  return kind === "solid"
    ? `${base} bg-white text-navy hover:bg-bg`
    : `${base} border-2 border-white/70 text-white hover:bg-white/10`;
}

/** 読み込み中・エラーなどの短いメッセージを、画面の中央に出す */
function Message({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-xl px-4 py-16 text-center">{children}</div>;
}
