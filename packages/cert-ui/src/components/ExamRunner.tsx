"use client";
/*
  ================================================================
  ExamRunner：問題を始める → 解く → 提出する → 結果を見る、の流れ（模擬試験・分野別の練習で共通）
  ================================================================
  "use client" ＝ ブラウザで動く部品の印。選んだ答え・残り時間・今の問題の番号など、
  操作のたびに変わる値（状態）を持つので、ブラウザで動かす必要があります。

  ■ ログイン中とゲストで、呼ぶ先が違う（2026-11-29 MX-7 後半）
    ログイン中 … API の Worker の操作（../lib/backend.ts）。startCertSession で始め、解答を選ぶたびに saveCertSession で途中保存し、
                 submitCertAttempt で提出する。サーバーが採点して、結果を記録に残す。
    ゲスト     … サーバーアクション（各アプリの src/app/actions.ts）。guest.start で始め、guest.submit で採点する。記録は残らない。
                 ゲストが解けるのは決まった回だけ（packages/cert-core/src/guest-access.ts）。範囲の外の回では、ログインの案内を出す
                 （本当に止めるのはサーバー側。画面の案内は、分かりやすくするためのもの）。

  ■ AWS AI（apps/aif/src/components/ExamRunner.tsx）からの変更（AWS-8。2026-12-02）
    - 試験の ID（exam）と、ゲストのサーバーアクション（guest）を props で受け取る。
      この部品は CLF・SAA・AIB の3つのサイトで共有する（packages/cert-ui）ので、どのサイトのものかを外から教えてもらう形にした。
      サーバーアクションは、サーバーの部品（回のページ）からブラウザの部品へ props で渡せる（Next.js のしくみ）。
    - 問題文の下に、コードのかたまり（q.code。SAA の JSON のポリシーなど）を等幅で出す（CodeBlockView）。
  ■ 本番の CBT の道具（2026-12-14 開発者の依頼。AWS の試験と Python 3 実践試験。CBT_TOOL_EXAMS）
    - 画面の左上に「マーカー」（色を選べる）「打ち消し線」「メモ」、右上に「画面の色」のプルダウン（packages/ui/src/cbt/CbtTools.tsx）
    - 問題文・選択肢の文字をなぞって選び、ボタンを押すと引ける。選択肢は、選ぶボタン（記号）と文を分けて並べる
  ■ 情報処理安全確保支援士（SC）のための変更（2026-12-05）
    - 選択肢の記号は、試験の設定の labels（AWS は A〜E、SC は ア〜エ）から出す。押したときに保存・送信する記号も同じ
    - 問題文の下に、表・コード（q.blocks）を出す（QuestionBlocksView）。過去問なら問題の上に出典（q.source）を出す
  ■ Python 3 実践試験のための変更（2026-12-15 の PY-4）
    - 選択肢がコードの問題（q.codeChoices）は、選択肢を等幅・折り返さず・その中だけ横にスクロールで出す（ChoiceText・AnnotatedChoice の code）

  ■ 正解はブラウザに先に来ない
    始めるときは「問題文だけ」が返ります。正解と解説は、提出したときの結果で初めて届きます（CLAUDE.md のルール1）。

  ■ 続きから再開（2026-11-29。ログイン中だけ）
    ログイン中は、途中の解答をサーバーに保存しています（saveCertSession）。開始画面を開いたとき、その回の解答中のセッション
    （締め切りの前のもの）があれば、サーバー（getCertResume）から途中の解答を受け取り、「続きから再開する」を出します。
    残り時間は、サーバーが始めたときに決めた終了時刻（deadline）から数えます（再開しても時間は延びない）。
    ゲストの途中の解答は保存しないので、ゲストは再開できません。

  ■ スマホの解答画面（2026-11-29。640px 未満の幅だけ。PC と 640〜1023px の見た目は今までどおり）
    - 上の帯（何問目か・解答済みの数・残り時間）を、画面の上に貼り付ける（sticky）。下へ読み進めても、残り時間が見える。
    - 問題番号の一覧は、ふだんは隠し、下の「一覧」ボタンで、画面の下から出てくる板（ボトムシート）に出す。
      65問の番号を問題の上に並べると、問題文が画面の下に押し出されてしまうため。番号のボタンは 44px の高さにして押しやすくする。
    - 「前へ・一覧・次へ・提出する」を、画面の下に貼り付ける。親指で届く場所に、いつも同じ並びで出す。
*/

import { domainName, getExamSpec, type ExamId } from "@study-shiken/cert-core/exam-spec";
import type { AnswerMap, GradedSet } from "@study-shiken/cert-core/grading";
import { nextSetFor, type SetRef } from "@study-shiken/cert-core/next-set";
import type { Label, PublicQuestion } from "@study-shiken/cert-core/types";
import { withBasePath } from "@study-shiken/ui/base-path";
import { AnnotatedChoice, AnnotatedText, CbtColorArea, CbtToolbar, useCbtTools } from "@study-shiken/ui/cbt/CbtTools";
import { STANDARD_COLORS_STYLE } from "@study-shiken/ui/cbt/color-scheme";
import { useLeaveGuard } from "@study-shiken/ui/leave-guard";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { fetchResume, saveSession, startSession, submitAttempt, type ResumableSession } from "../lib/backend";
import type { GradedExam, StartedExam } from "../lib/guest.server";
import { formatClock, remainingSeconds } from "../lib/timer";
import { useAuthStatus } from "../lib/use-auth-status";
import { ChoiceText } from "./ChoiceText";
import { CodeBlockView } from "./CodeBlockView";
import { PastSourceNote, QuestionBlocksView } from "./ExplanationView";
import { ResultView, type DomainLinks } from "./ResultView";
import { Button, LinkButton } from "./ui/Button";
import { Card, Notice } from "./ui/Card";

/**
 * ゲストの出題・採点をするサーバーアクションの組（各アプリの src/app/actions.ts の関数）。
 * import type で読むのは「型」だけなので、guest.server.ts（"server-only"）の中身がブラウザ用のファイルに入ることはない。
 */
export type GuestActions = {
  start: (setId: string) => Promise<StartedExam>;
  submit: (setId: string, answers: AnswerMap) => Promise<GradedExam>;
};

/**
 * 解答画面に、マーカー・打ち消し線・メモ・画面の色の道具を出す試験（2026-12-14 開発者の依頼）。
 * AWS の本番の試験（テストセンターの CBT）の画面に合わせたもの。
 * Python 3 実践試験（pyj）も、本番がテストセンターのパソコンで受ける CBT なので出す（2026-12-15 の PY-4。開発者の決定 Q6。
 * docs/spec/22-python-jissen.md）。本番では筆記用具・メモ帳を持ち込めないので、画面の中のメモの道具が役に立つ。
 * AWS デベロッパー アソシエイト（dva。2026-12-21）も、ほかの AWS 認定と同じ本番の画面なので出す。
 * 支援士・G検定は本番の画面が違うので、出さない（packages/ui/src/cbt/CbtTools.tsx）。
 */
const CBT_TOOL_EXAMS: readonly ExamId[] = ["clf", "saa", "aib", "pyj", "dva"];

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
 * @param props.exam 試験の ID（"clf" | "saa" | "aib"）
 * @param props.guest ゲストの出題・採点のサーバーアクション
 * @param props.setId 回の ID
 * @param props.guestAllowed ログインしなくても解ける回か（画面の案内に使う。本当に止めるのはサーバー）
 * @param props.startLabel 開始ボタンの文字
 * @param props.sets すべての回（ID・種類・分野・番号・名前だけ）。結果の画面の「次の回を解く」を決めるのに使う
 * @param props.domainLinks 分野ごとの復習のリンク（結果の画面の「苦手な分野を復習する」に使う）
 */
export function ExamRunner({
  exam,
  guest,
  setId,
  guestAllowed,
  startLabel,
  sets = [],
  domainLinks,
}: {
  exam: ExamId;
  guest: GuestActions;
  setId: string;
  guestAllowed: boolean;
  startLabel: string;
  sets?: SetRef[];
  domainLinks?: DomainLinks;
}) {
  const authStatus = useAuthStatus();
  const spec = getExamSpec(exam);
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
  const [gridOpen, setGridOpen] = useState(false); //            スマホで問題番号の一覧（ボトムシート）を開いているか
  const gridButtonRef = useRef<HTMLButtonElement>(null); //      一覧を閉じたとき、フォーカスを戻す先（「一覧」ボタン）
  /*
    マーカー・打ち消し線・メモ・画面の色（AWS の試験だけ画面に出す）。
    フックは、出さない試験でも毎回同じ順で呼ぶ決まりなので、ここで必ず呼ぶ（React のフックの決まり）
  */
  const cbtEnabled = CBT_TOOL_EXAMS.includes(exam);
  const tools = useCbtTools(questions[index]?.id);

  /*
    解いている途中（提出の採点を待っているあいだも含む）は、「途中です」の印を立てる（packages/ui/src/leave-guard.ts。2026-11-30）。
    スマホで上へ引っぱって更新したときは、画面の中の確認ダイアログにこの文を出し、ブラウザの再読み込みでは確認を出します。
    文はログイン中とゲストで変える（ファイル先頭の「続きから再開」のとおり、再開できるのはログイン中だけのため）。
      ログイン中 … sessionId がある。途中の解答は、選んでから少し待って（SAVE_DELAY_MS）サーバーに保存している
      ゲスト     … 途中の解答はどこにも保存していないので、読み込み直すと消える
  */
  useLeaveGuard(
    phase === "solving" || phase === "submitting",
    sessionId
      ? "途中の解答はサーバーに保存しているので、読み込み直したあと「続きから再開する」で続けられます。ただし、最後に選んだ答えは保存が間に合わずに消えることがあります。模擬試験の残り時間は、読み込み直すあいだも進みます。"
      : "ゲストで解いているときは、途中の解答を保存していません。読み込み直すと、選んだ答えがすべて消えて、最初からになります。",
  );

  /*
    ログイン中と分かったら、この回の続きから再開できるセッションがあるかを聞く。
    読み終わる前に画面を離れたら、結果を使わない（cancelled）
  */
  useEffect(() => {
    if (authStatus !== "authenticated") return;
    let cancelled = false;
    fetchResume(exam, setId)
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
  }, [authStatus, exam, setId]);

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
    tools.reset(); // マーカー・メモは、新しく解き始めるたびに空にする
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

  /** 開始ボタン：ログイン中なら API の操作（startCertSession）、ゲストならサーバーアクションで、その回の問題文を受け取る */
  async function begin() {
    setPhase("loading");
    setError("");
    setNeedsLogin(false);
    let started: { minutes: number | null; questions: PublicQuestion[]; deadline?: string | null };
    try {
      if (authStatus === "authenticated") {
        const s = await startSession(exam, setId);
        setSessionId(s.sessionId);
        setResumable(null);
        started = s;
      } else {
        const g = await guest.start(setId);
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
        const r = await submitAttempt(exam, sessionId, sent);
        setResult({ graded: r, saved: true, late: r.late });
      } else {
        const g = await guest.submit(setId, sent);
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
      saveSession(exam, sessionId, answeredOnly(questions, next))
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

  /*
    スマホの問題番号の一覧（ボトムシート）を開いている間は、Esc キーで閉じられるようにする。
    閉じたら、フォーカスを「一覧」ボタンに戻す（キーボードで操作している人が、どこにいるか分からなくならないように）。
  */
  useEffect(() => {
    if (!gridOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setGridOpen(false);
        gridButtonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [gridOpen]);

  const remaining = endsAt === null ? null : remainingSeconds(endsAt, now);

  if (phase === "result" && result) {
    return (
      <ResultView
        exam={exam}
        result={result.graded}
        questions={questions}
        onRestart={() => setPhase("ready")}
        saved={result.saved}
        late={result.late}
        loginHref={loginHref}
        setId={setId}
        /*
          次の回。ログインしていると確かめられないうちは、ゲストとして「ゲストが解ける回」だけから選ぶ
          （ログイン中の人に、解ける回を少なめに勧めるほうが、解けない回を勧めるより困らないため）
        */
        next={nextSetFor(spec, setId, sets, authStatus !== "authenticated")}
        domainLinks={domainLinks}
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
        {/*
          max-sm:min-h-[2lh] ＝ スマホの幅では、2行ぶりの高さを先に取っておく（lh ＝ 1行の高さ。2026-11-29 の表示の速さの点検で足した）。
          ログインの状態が分かる前の文（1行）が、分かったあとの文（スマホでは2行）に変わると、下の欄が押し下げられて
          画面がずれる（CLS ＝ 読み込み中の画面のずれ。Google が表示の良さの指標にしている）ためです。PC では1行に収まるので変えていません。
        */}
        <p className="mt-3 text-sm text-sub max-sm:min-h-[2lh]" data-testid="record-note">
          {authStatus === "authenticated" ? (
            "ログイン中です。結果は記録に残ります。"
          ) : authStatus === "unauthenticated" ? (
            <>
              ログインしないで解くと、結果は記録に残りません。{" "}
              {/* ふつうの <a> には、Next.js が住所の頭（例 "/sc"）を付けないので、withBasePath で付ける */}
              <a href={withBasePath(loginHref)} className="font-bold text-navy underline underline-offset-4">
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
    // data-focus-screen ＝ 問題を解く画面の印。この画面では、暗い表示と下のタブバーを使わない（本番の CBT に近い見た目のまま。packages/ui/src/mobile.css）
    <div className="grid gap-4 lg:grid-cols-[1fr_14rem]" data-focus-screen>
      {/*
        min-w-0：格子（grid）の中の箱は、ふつうは中身の幅より狭くならない（min-width: auto）。
        横にスクロールさせたい長いコード（問題文のコード・コードの選択肢。Python 3 実践試験）があると、
        箱がコードの幅まで広がって、スマホでページごと横にはみ出していたので、狭くなれるようにする（2026-12-15。PY-4）
      */}
      <div className="min-w-0">
        {/*
          上の帯：何問目か・残り時間・解答済みの数。
          スマホでは画面の上に貼り付ける（max-sm:sticky top-0）。-mx-4 と px-4 で、帯の背景を画面の端まで広げる
        */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm max-sm:sticky max-sm:top-0 max-sm:z-20 max-sm:-mx-4 max-sm:flex-nowrap max-sm:border-b max-sm:border-line max-sm:bg-bg max-sm:px-4 max-sm:py-2">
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

        {/* 問題の画面の左上：マーカー・打ち消し線・メモ。右上：画面の色（AWS の試験だけ。2026-12-14） */}
        {cbtEnabled && <CbtToolbar tools={tools} />}

        {/* 画面の色を効かせる入れ物。マーカーを引ける範囲（問題文と選択肢）も、この中だけ */}
        <CbtColorArea tools={tools}>
        {/* max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（画面の端とカードの余白が重なり、問題文の幅が狭くなるため。2026-12-12） */}
        <Card as="section" aria-labelledby="q-title" className="max-sm:p-3" data-testid="question">
          <p className="mb-1 text-xs text-sub">
            分野{q.domain}：{domainName(spec, q.domain)}
          </p>
          <h2 id="q-title" className="sr-only">
            問{index + 1}
          </h2>
          {/* 過去問の出典（SC の過去問だけ。IPA の利用条件で、問題の上に必ず出す） */}
          {q.source && <PastSourceNote source={q.source} />}
          {/* whitespace-pre-wrap ＝ 問題文の改行をそのまま出す */}
          <p className="mb-4 whitespace-pre-wrap">
            <AnnotatedText text={q.question} field="q" list={tools.list} />
          </p>
          {/*
            コードのかたまり（SAA の JSON のポリシーなど）・表（SC）。ある問題だけ。
            画面の色を変えても、この2つは白の地のまま見せる（中で決まった明るい地を使っていて、文字の色だけ変わると読めなくなるため）
          */}
          {(q.code || (q.blocks && q.blocks.length > 0)) && (
            <div style={STANDARD_COLORS_STYLE}>
              {q.code && <CodeBlockView code={q.code} className="mb-4" />}
              {q.blocks && q.blocks.length > 0 && <QuestionBlocksView blocks={q.blocks} className="mb-4" />}
            </div>
          )}
          {q.answerCount > 1 && (
            <p className="mb-3 text-sm font-bold text-navy" data-testid="multi-note">
              （{q.answerCount}つ選択）あと {Math.max(0, q.answerCount - selected.length)} つ選んでください
            </p>
          )}
          <ul className="space-y-2">
            {q.choices.map((c, i) => {
              // 記号は試験ごとに違う（AWS は A〜E、SC は ア〜エ。試験の設定の labels）
              const label = spec.labels[i];
              const on = selected.includes(label);
              if (cbtEnabled) {
                // AWS の試験：選択肢の文も、なぞって選んでマーカー・打ち消し線を引ける形（packages/ui/src/cbt/CbtTools.tsx）
                return (
                  <li key={label}>
                    <AnnotatedChoice
                      label={label}
                      text={c}
                      field={`c${i}`}
                      on={on}
                      onToggle={() => toggle(label)}
                      list={tools.list}
                      // 選択肢がコードの問題（Python 3 実践試験の codeChoices）は、等幅・折り返さず・横にスクロール
                      code={q.codeChoices === true}
                    />
                  </li>
                );
              }
              return (
                <li key={label}>
                  {/*
                    aria-pressed ＝ 押された状態かどうかを読み上げソフトに伝える属性（選んだかどうか）。
                    色だけでなく「✓」の印でも選んだことを示す。
                    max-sm:gap-2 max-sm:px-2.5 ＝ スマホでは、記号の後ろのすき間と左右の余白を少し詰め、選択肢の文の幅を広く取る（2026-12-12）
                  */}
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(label)}
                    className={`flex min-h-11 w-full items-start gap-3 rounded-md border-2 px-3 py-2 text-left max-sm:gap-2 max-sm:px-2.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel ${
                      on ? "border-sel bg-blue-50" : "border-line bg-white hover:border-navy"
                    }`}
                  >
                    <span className="font-bold">{on ? "✓" : ""}{label}</span>
                    {/* 選択肢がコードの問題（codeChoices）は等幅で出す（ChoiceText。いまは CBT の道具を出す試験だけにあるが、念のため） */}
                    <ChoiceText text={c} code={q.codeChoices === true} />
                  </button>
                </li>
              );
            })}
          </ul>
          {/* スマホでは、枠つきの幅いっぱいの押しやすい形にする（チェックの印も大きく） */}
          <label className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm max-sm:flex max-sm:w-full max-sm:rounded-md max-sm:border max-sm:border-line max-sm:px-3">
            <input
              className="max-sm:size-5"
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
        </CbtColorArea>

        {/*
          前へ・次へ・提出する。スマホでは画面の下に貼り付け（max-sm:sticky bottom-0）、4つを同じ幅で並べる（grid-cols-4）。
          pb の env(safe-area-inset-bottom) ＝ iPhone の画面の下のバー（ホームに戻る線）の高さ。PWA でホーム画面から開いたとき、
          ボタンがその線に重ならないように空ける（線のない画面では 0）。
        */}
        <div className="mt-4 flex flex-wrap gap-2 max-sm:sticky max-sm:bottom-0 max-sm:z-20 max-sm:-mx-4 max-sm:grid max-sm:grid-cols-4 max-sm:border-t max-sm:border-line max-sm:bg-paper max-sm:px-4 max-sm:pt-2 max-sm:pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
          <Button variant="secondary" onClick={() => setIndex(index - 1)} disabled={index === 0} className="max-sm:px-2">
            前へ
          </Button>
          {/* 問題番号の一覧を開くボタン（スマホだけ。PC では一覧がいつも横に出ている） */}
          <Button
            ref={gridButtonRef}
            variant="secondary"
            onClick={() => setGridOpen(true)}
            aria-expanded={gridOpen}
            aria-controls="question-grid"
            className="max-sm:px-2 sm:hidden"
          >
            一覧
          </Button>
          <Button variant="secondary" onClick={() => setIndex(index + 1)} disabled={index === questions.length - 1} className="max-sm:px-2">
            次へ
          </Button>
          <Button onClick={() => setConfirming(true)} disabled={phase === "submitting"} className="ml-auto max-sm:ml-0 max-sm:px-2">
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

      {/*
        問題番号の一覧：押すとその問題へ。解答済み・見直しの印を、色だけでなく文字でも示す。
        スマホでは、ふだんは隠し（max-sm:hidden）、「一覧」ボタンで画面の下から出す板（ボトムシート）にする。
        後ろの半透明の幕を押すか、「閉じる」か、Esc キーで閉じる。番号を押しても閉じる。
      */}
      {gridOpen && (
        <div aria-hidden="true" className="fixed inset-0 z-30 bg-black/40 sm:hidden" onClick={() => setGridOpen(false)} />
      )}
      <div
        id="question-grid"
        className={`order-first lg:order-none ${
          gridOpen
            ? "max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-40 max-sm:max-h-[75vh] max-sm:overflow-y-auto max-sm:rounded-t-xl max-sm:bg-paper max-sm:px-4 max-sm:pt-3 max-sm:pb-[calc(1rem+env(safe-area-inset-bottom))] max-sm:shadow-2xl"
            : "max-sm:hidden"
        }`}
      >
        <div className="mb-2 flex items-center justify-between sm:hidden">
          <p className="font-bold text-navy">
            問題番号の一覧
            <span className="block text-xs font-normal text-sub">
              解答済み {answeredCount} / {questions.length}
            </span>
          </p>
          <Button variant="secondary" onClick={() => setGridOpen(false)}>
            閉じる
          </Button>
        </div>
        <nav aria-label="問題番号の一覧">
          <ol className="grid grid-cols-8 gap-1 sm:grid-cols-10 lg:grid-cols-5 max-sm:grid-cols-6 max-sm:gap-2">
            {questions.map((x, i) => {
              const done = isAnswered(x, answers[x.id]);
              const mark = marked.has(x.id);
              return (
                <li key={x.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setIndex(i);
                      setGridOpen(false);
                    }}
                    aria-current={i === index ? "step" : undefined}
                    aria-label={`問${i + 1}${done ? "（解答済み）" : "（未解答）"}${mark ? "（見直し）" : ""}`}
                    className={`relative h-9 w-full rounded border text-xs tabular-nums max-sm:h-11 max-sm:text-sm ${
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
        {/* スマホの一覧の下に、印の見方を出す */}
        <p className="mt-3 text-xs text-sub sm:hidden">色の濃い番号は解答済み、<span className="text-accent">●</span> は「あとで見直す」の印です。</p>
      </div>
    </div>
  );
}
