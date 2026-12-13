"use client";
/*
  ================================================================
  ResultScreen：結果画面の本体
  ================================================================
  docs/spec/03-features.md 2-3 の内容を表示します。

    - 得点（模擬試験は1000点換算と合格ライン、練習は正解数）と、IRT についての注記
    - かかった時間
    - 分野別の正答数・正答率（棒グラフと数字）
    - 問題番号ごとの正誤一覧（押すと、その問題の解説へ移動）
    - 「次にやること」（2026-11-26）：間違えた問題の解説へ・次の回を解く・もう一度解く・一覧へ。得点のすぐ下に置く
    - 全問の解説。「不正解の問題だけ」に絞り込める。「問題文を見る」で問題と解説を並べて表示。
      解説は1問ずつ開け閉めでき、最初は不正解の問題だけを開いておく（2026-11-26。全部開いていると、
      5問の練習でも PC で約8,000px の長さになり、見直したい問題を探しにくかったため）
    - （ログインした人の結果だけ）「日記に書く」のリンク。マイページの学習日記（M15）で、提出した日を開く
    - 「結果をシェアする」の欄（M12。ShareResult.tsx）。X への投稿と、Instagram 用の画像の保存。
      2026-11-26 から「次にやること」の下に置く（復習の流れをさえぎらないように）
    - 「次のステップ」（G-4。2026-12-06。packages/ui/src/NextSteps.tsx）：解説のあと、いちばん下のボタンの上に置く。
      模擬試験で合格ラインに届いた（result.passed）ら、次の試験（支援士）とその「〜とは？」の記事。
      届いていない・練習（passed が null）なら、この試験の練習と「〜とは？」の記事（packages/roadmap の recommendNext）。
      上の「次にやること」と同じ行き先（今解いた回・次の回）は、exclude で外して2度出さない。
    - 「この分野を記事で復習する」（M-1。2026-12-06。docs/spec/19-mini-quiz-backlinks.md。packages/ui/src/ReviewArticles.tsx）：
      「次にやること」のすぐ下に置く。正答率 60%未満の細かい分野（subCategory）をすべて（最大3つ。なければいちばん低い分野1つ）と、
      まちがえた問題の細かい分野について、その分野の解説記事（src/lib/articles.ts の pickArticlesForSubCategory。問題のページの
      「この分野の解説記事」と同じ選び方）を並べる。選び方は packages/roadmap の pickReviewGroups。
      ここに出した記事は「次のステップ」の exclude にも入れる。同じ記事が重なったときは、次のステップの側を外す
      （分野と正答率を添えたこちらのほうが「なぜその記事か」が分かり、画面の上のほうで先に目に入るため）。

  ゲストの結果（/result/guest）と、ログインユーザーの結果（/result/<受験ID>）の両方で使います。
  結果を手に入れる場所は、次の順です。

    1. そのタブの sessionStorage（提出したときに受け取った結果。正解・解説を含む）
    2. （ログインユーザーで 1 にないとき）サーバーの getReview に問い合わせる。
       マイページの履歴から開いたときや、別のタブで開いたときがこれにあたります。
         - 読めたとき … 提出直後と同じ画面（ResultView）で表示する
         - エラー     … 「見つかりません」などのメッセージを表示する

  正解・解説は、サーバーが返したものだけを表示します。本人の受験かどうかの判定は getReview（サーバー）が行い、
  この画面では判定しません（画面の判定は、開発者ツールで書き換えられてしまうため）。

  見た目は docs/design/guidelines.md（M5 のデザインの決まり）に合わせています。
  正誤や合否は、色だけでなく「◯／×」などの記号と文字でも示します（色の見分けがつきにくい人にも伝わるように）。

  "use client" にしているのは、sessionStorage を読むこと、ログイン状態を見ること、
  絞り込み・開閉のボタンや文字の大きさのスライダーがあるためです。
*/

import { type ReactNode, useEffect, useMemo, useState } from "react";

import { recommendNext, stepHref } from "@study-shiken/roadmap/recommend";
import { pickReviewGroups, type ReviewArea } from "@study-shiken/roadmap/review";
// この画面には、同じ名前の部品 NextSteps（「次にやること」の欄）がもうあるので、共通の部品は別の名前で読む
import { NextSteps as RoadmapNextSteps } from "@study-shiken/ui/NextSteps";
import { PromoSlot } from "@study-shiken/ui/PromoSlot";
import { ReviewArticles } from "@study-shiken/ui/ReviewArticles";

import { jstDate } from "../../../shared/date";
import { nextSet, type SetRef } from "../../../shared/next-set";
import { formatDuration } from "../../../shared/exam-session";
import type { CategoryStat } from "../../../shared/grading";
import { FontScaleSlider } from "@/components/exam/FontScaleSlider";
import { QuestionFeedback } from "@/components/feedback/QuestionFeedback";
import { ExplanationView } from "@/components/question/ExplanationView";
import { QuestionView } from "@/components/question/QuestionView";
import { ShareResult } from "@/components/result/ShareResult";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card, Notice, PageHeader } from "@/components/ui/Card";
import { fetchReview } from "@/lib/api";
import { pickArticlesForSubCategory } from "@/lib/articles";
import { useFontScale } from "@/lib/font-scale";
import { loadAttemptResult, loadGuestResult } from "@/lib/guest-storage";
import { useAuthStatus } from "@/lib/use-auth-status";
import { useFeedback } from "@/lib/use-feedback";
import { useMounted } from "@/lib/use-mounted";
import type { AttemptResult, GuestResult } from "@/types/exam";
import { CATEGORY_LABELS, SUB_CATEGORY_LABELS, type Category, type SubCategory } from "@/types/question";

/**
 * 結果画面に表示するデータ。
 * ゲストの結果（GuestResult）か、ログインユーザーの結果（AttemptResult：受験IDと late つき）のどちらか。
 * getReview の結果も、AttemptResult と同じ形に直してから渡します。
 */
type ResultData = GuestResult | AttemptResult;

/** 読み込み中の表示（いくつかの場所で同じものを出すので、部品にしておく） */
function Loading() {
  // role="status" ＝ 読み上げソフトに「いまの状態のお知らせ」として伝える
  return (
    <p className="p-8 text-center text-sub" role="status">
      読み込んでいます…
    </p>
  );
}

/**
 * 結果が表示できないとき（結果がない・ログインが要る・エラー）の、短いお知らせの画面。
 *
 * @param props.children お知らせの本文と、次に進むボタン
 */
function MessageScreen({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-xl px-4 py-12">{children}</main>;
}

/**
 * 結果画面。
 *
 * @param props.attemptId ログインユーザーの受験ID。省略したらゲストの結果を表示する
 * @param props.sets すべてのセット（ID・モード・番号・名前だけ）。「次の回を解く」のリンクを作るのに使う。
 *                   sets.json はサーバー側でしか読めないので、結果のページ（サーバー部品）が渡す
 */
export function ResultScreen({ attemptId, sets }: { attemptId?: string; sets: readonly SetRef[] }) {
  const mounted = useMounted();
  /*
    useMemo ＝ 計算した値を覚えておき、[] の中の値が変わったときだけ計算し直すフック。
    sessionStorage の JSON は大きい（問題本文と解説を含む）ので、描き直すたびに読み直さないようにしています。
  */
  const data = useMemo(
    () => (!mounted ? null : attemptId ? loadAttemptResult(attemptId) : loadGuestResult()),
    [mounted, attemptId],
  );

  if (!mounted) return <Loading />;
  if (data) return <ResultView data={data} sets={sets} />;
  if (attemptId) {
    /*
      key に受験IDを渡すと、受験IDが変わったときに部品が作り直され、
      前の受験の表示や読み込みの状態が残らないようにできます。
    */
    return <SavedResult key={attemptId} attemptId={attemptId} sets={sets} />;
  }
  return (
    <MessageScreen>
      <Notice kind="info" title="表示できる結果がありません">
        <p className="mb-4">結果は、提出したタブを閉じると消えます。</p>
        <LinkButton href="/mock" variant="secondary">
          セットの一覧へ
        </LinkButton>
      </Notice>
    </MessageScreen>
  );
}

/** SavedResult の状態（読み込み中 → 読めた・エラーのどちらか） */
type SavedState = { kind: "loading" } | { kind: "full"; data: AttemptResult } | { kind: "error"; message: string };

/**
 * サーバー（getReview）に保存された受験を読み、内容に合わせた画面を表示する。
 * ログインしていなければ、ログインの案内を出す（getReview は本人しか呼べないため）。
 *
 * @param props.attemptId 受験ID
 * @param props.sets すべてのセット（ResultView に渡す）
 */
function SavedResult({ attemptId, sets }: { attemptId: string; sets: readonly SetRef[] }) {
  /*
    useAuthStatus ＝ ログイン状態を読むフック（src/lib/use-auth-status.ts）。次の3つのどれかを返します。
      "configuring"     … まだ確かめている途中
      "authenticated"   … ログインしている
      "unauthenticated" … ログインしていない
  */
  const authStatus = useAuthStatus();
  const signedIn = authStatus === "authenticated";
  const [state, setState] = useState<SavedState>({ kind: "loading" });

  /*
    useEffect ＝ 画面を表示したあとに動かす処理を書くフック。ここでサーバーに問い合わせます。
    cancelled は、返事が届く前に画面を離れたとき、もう使わない部品の状態を書き換えないための目印です。
  */
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetchReview(attemptId)
      .then((review) => {
        if (cancelled) return;
        // ResultView で表示できるよう、AttemptResult と同じ形に詰め直す
        setState({
          kind: "full",
          data: {
            attemptId: review.attemptId,
            setId: review.setId,
            title: review.title,
            late: review.late,
            result: review.result,
            bodies: review.bodies,
            keys: review.keys,
            durationSec: review.durationSec,
            submittedAt: review.submittedAt,
          },
        });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        // API が返したエラーの文言（例：「受験の記録が見つかりません」）が届く
        setState({ kind: "error", message: e instanceof Error ? e.message : "結果を読み込めませんでした。" });
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn, attemptId]);

  if (authStatus === "configuring") return <Loading />;

  if (!signedIn) {
    return (
      <MessageScreen>
        <Notice kind="info" title="ログインが必要です">
          <p className="mb-4">受験の記録は、ログインすると見られます。</p>
          <LinkButton href={`/login?next=/result/${encodeURIComponent(attemptId)}`}>ログインする</LinkButton>
        </Notice>
      </MessageScreen>
    );
  }

  switch (state.kind) {
    case "loading":
      return <Loading />;
    case "full":
      return <ResultView data={state.data} sets={sets} />;
    case "error":
      return (
        <MessageScreen>
          {/* kind="error" の Notice は role="alert" になり、読み上げソフトがすぐに読み上げる */}
          <Notice kind="error" title="この結果は表示できません">
            <p className="mb-4">{state.message}</p>
            <LinkButton href="/mypage">マイページへ</LinkButton>
          </Notice>
        </MessageScreen>
      );
  }
}

/**
 * 結果の表示（得点・分野別・正誤一覧・解説）。
 * 提出直後の結果（sessionStorage）でも、getReview の結果でも、同じこの部品で表示します。
 *
 * @param props.data 表示する結果（正解・解説を含む。サーバーが返したもの）
 * @param props.sets すべてのセット（「次の回を解く」に使う）
 */
function ResultView({ data, sets }: { data: ResultData; sets: readonly SetRef[] }) {
  // 受験IDがあれば、サーバーに保存されたログインユーザーの結果
  const attemptId = "attemptId" in data ? data.attemptId : undefined;
  /*
    文字の大きさは、解答画面と同じフック（useFontScale）で読み書きします。
    解答画面で選んだ大きさが引き継がれ、ここで変えれば、次に解くときにも同じ大きさになります。
  */
  const [fontScale, setFontScale] = useFontScale();
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [openQuestions, setOpenQuestions] = useState<Set<number>>(new Set()); // 「問題文を見る」を開いている問題番号
  /*
    誤り報告・評価の欄（M10）に使う「ログインしているか」と「前につけた星」。
    問題ごとに読むと20回問い合わせることになるので、ここで1回だけ読んで、各問題の欄に渡す
  */
  const feedback = useFeedback();

  const { result, bodies, keys } = data;
  const shown = result.questions.filter((q) => !onlyWrong || !q.correct);
  const wrongCount = result.questions.filter((q) => !q.correct).length;
  const next = nextSet(data.setId, sets);
  const reviewGroups = reviewGroupsOf(result.bySubCategory, bodies);
  /*
    次のステップ（G-4）。passed は得点のカードと同じ値（模擬試験で合格ラインに届いたか。練習は null なので「届いていない」と同じ扱い）。
    今解いた回と「次の回を解く」の回は、上の「次にやること」にもうあるので外す。
    「この分野を記事で復習する」に出した記事も外す（ファイルの先頭の説明）。
  */
  const roadmapSteps = recommendNext({
    where: "result",
    exam: "fe",
    passed: result.passed === true,
    exclude: [
      stepHref("fe", `/sets/${data.setId}`),
      next ? stepHref("fe", `/sets/${next.id}`) : null,
      ...reviewGroups.flatMap((g) => g.links.map((l) => stepHref("fe", l.href))),
    ],
  });

  /*
    解説を開いている問題の番号。最初は「不正解の問題」だけを開いておきます。
    useState に関数を渡すと、最初の1回だけその関数で初めの値を作ります（描き直すたびに作り直さない）。
  */
  const [openExpl, setOpenExpl] = useState<Set<number>>(
    () => new Set(result.questions.filter((q) => !q.correct).map((q) => q.no)),
  );
  const allOpen = openExpl.size === result.questions.length;

  /** 1問の解説の開け閉め */
  const toggleExpl = (no: number) =>
    setOpenExpl((prev) => {
      const nextSetOfNo = new Set(prev);
      if (nextSetOfNo.has(no)) nextSetOfNo.delete(no);
      else nextSetOfNo.add(no);
      return nextSetOfNo;
    });

  /** 正誤一覧の番号を押したとき：絞り込みを外し、その問題の解説を開く（閉じたままだと、移動しても中身が見えないため） */
  const openFromList = (no: number) => {
    setOnlyWrong(false);
    setOpenExpl((prev) => new Set(prev).add(no));
  };

  /** 「次にやること」の「間違えた問題の解説を見る」：不正解だけに絞って開き、解説の見出しまで画面を動かす */
  const showWrong = () => {
    setOnlyWrong(true);
    setOpenExpl(new Set(result.questions.filter((q) => !q.correct).map((q) => q.no)));
    document.getElementById("expl-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /** 「問題文を見る」の開け閉め */
  const toggleQuestion = (no: number) =>
    setOpenQuestions((prev) => {
      const next = new Set(prev); // 前の Set を直接変えず、新しく作る（React が変化に気づけるように）
      if (next.has(no)) next.delete(no);
      else next.add(no);
      return next;
    });

  return (
    // data-focus-screen ＝ 結果の画面の印（暗い表示と下のタブバーを使わない。2026-12-06。packages/ui/src/mobile.css）
    <main className="mx-auto w-full max-w-5xl px-4 py-8" data-focus-screen>
      <PageHeader
        title={`結果：${data.title}`}
        description={`提出：${new Date(data.submittedAt).toLocaleString("ja-JP")}`}
      />

      {"late" in data && data.late && (
        // 締め切り（終了時刻＋猶予）を過ぎて届いた提出は、保存されていた解答で採点している（02-data-model.md 2-7）
        <Notice kind="warning" className="mb-6" data-testid="late-notice">
          <p role="status">時間を過ぎて届いたため、保存されていた解答で採点しました。</p>
        </Notice>
      )}
      {!attemptId && (
        <Notice kind="info" className="mb-6" title="この結果は保存されていません">
          <p className="mb-3 text-sm">このタブを閉じると消えます。ログインすると、結果を保存して、あとから見直せます。</p>
          <LinkButton href="/login" variant="secondary">
            ログインして結果を保存する
          </LinkButton>
        </Notice>
      )}

      <ScoreCard result={result} durationSec={data.durationSec} />

      {/*
        次にやること（2026-11-26）。以前は「もう一度解く」「一覧へ」がページのいちばん下にしかなく、
        解説を全部読み飛ばさないとたどり着けなかったため、得点のすぐ下に置きます。
      */}
      <NextSteps
        wrongCount={wrongCount}
        onShowWrong={showWrong}
        setId={data.setId}
        mode={result.mode}
        next={next}
      />

      {/* この分野を記事で復習する（M-1。出す記事がなければ何も出ない。全問正解のときなど） */}
      <ReviewArticles groups={reviewGroups} className="mb-8" />

      {/*
        SNS シェア（M12）。ログインした人は受験ID、ゲストは採点のときに受け取ったトークンでカードを作る。
        ゲストの結果に shareToken があるのは、提出したタブ（sessionStorage）の結果だけ
      */}
      <ShareResult attemptId={attemptId} shareToken={"shareToken" in data ? data.shareToken : undefined} />

      {/* 分野別 */}
      <section className="mb-8" aria-labelledby="stat-title">
        <h2 id="stat-title" className="section-title mb-3">
          分野別の正答率
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <StatBars title="分野" stats={result.byCategory} label={(k) => CATEGORY_LABELS[k]} />
          <StatBars title="細かい分野" stats={result.bySubCategory} label={(k) => SUB_CATEGORY_LABELS[k]} />
        </div>
      </section>

      {/* 正誤一覧 */}
      <section className="mb-8" aria-labelledby="list-title">
        <h2 id="list-title" className="section-title mb-1">
          正誤一覧
        </h2>
        <p className="mb-3 text-sm text-sub">番号を押すと、その問題の解説へ移動します。</p>
        {/*
          grid の auto-fill ＝ 幅に入るだけ並べて、入りきらない分は次の行へ回す並べ方。
          スマホ幅（375px）でも横にはみ出しません。
        */}
        <ol className="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-2">
          {result.questions.map((q) => (
            <li key={q.no}>
              {/* # で始まるリンク：同じページの中の、その問題の解説へ移動する */}
              <a
                href={`#q-${q.no}`}
                onClick={() => openFromList(q.no)} // 絞り込みを外し、閉じていた解説も開く（移動先に中身があるように）
                className={`flex min-h-14 flex-col items-center justify-center rounded-md border-2 bg-paper py-1 text-xs focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel ${
                  q.correct ? "border-ok text-ok hover:bg-green-50" : "border-ng text-ng hover:bg-red-50"
                }`}
                aria-label={`問${q.no}、${q.correct ? "正解" : "不正解"}`}
              >
                <span className="font-bold text-ink">問{q.no}</span>
                <span className="font-bold">
                  <span aria-hidden="true">{q.correct ? "◯" : "×"}</span> {q.correct ? "正解" : "不正解"}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </section>

      {/* 全問の解説 */}
      <section aria-labelledby="expl-title">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id="expl-title" className="section-title">
            解説
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {/* 押せる範囲を広げるため、文字（label）全体を押せるようにし、高さも 44px にしている */}
            {/* 全部の解説をまとめて開く・閉じる */}
            <Button
              variant="secondary"
              className="text-sm"
              onClick={() =>
                setOpenExpl(allOpen ? new Set() : new Set(result.questions.map((q) => q.no)))
              }
            >
              {allOpen ? "解説をすべて閉じる" : "解説をすべて開く"}
            </Button>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={onlyWrong}
                onChange={(e) => setOnlyWrong(e.target.checked)}
                className="h-5 w-5 accent-navy"
              />
              不正解の問題だけ表示する
            </label>
            {/*
              文字の大きさのスライダー（解答画面と同じ部品）。
              この部品は解答画面の紺色の帯に置く前提で、つまみが白（accent-white）なので、紺色の枠で囲んでいます。
            */}
            <div className="flex min-h-11 items-center rounded-md bg-navy px-3 text-white">
              <FontScaleSlider value={fontScale} onChange={setFontScale} />
            </div>
          </div>
        </div>

        {shown.length === 0 && (
          <Notice kind="success" title="不正解の問題はありません">
            全問正解です。
          </Notice>
        )}

        {shown.map((q) => {
          const i = q.no - 1;
          const open = openQuestions.has(q.no);
          const explOpen = openExpl.has(q.no);
          return (
            /*
              外側の div に id を付け、正誤一覧のリンク（#q-番号）の移動先にしています。
              scroll-mt-4 ＝ 移動したとき、画面の上の端に少し余白を空ける。
            */
            <div key={q.no} id={`q-${q.no}`} className="mb-6 scroll-mt-4">
              {/* max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（このカードの中に解説の枠が入れ子になり、文の幅が狭くなるため。2026-12-12） */}
              <Card as="article" aria-labelledby={`q-${q.no}-title`} className="max-sm:p-3" data-testid={`expl-${q.no}`}>
                <header
                  className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${explOpen ? "mb-3 border-b border-line pb-3" : ""}`}
                >
                  <h3 id={`q-${q.no}-title`} className="text-lg font-bold">
                    問{q.no}
                  </h3>
                  <span
                    className={`rounded-md border-2 px-2 py-0.5 font-bold ${
                      q.correct ? "border-ok bg-green-50 text-ok" : "border-ng bg-red-50 text-ng"
                    }`}
                  >
                    {q.correct ? "◯ 正解" : "× 不正解"}
                  </span>
                  <span className="text-sm">
                    あなたの解答：<span className="font-bold">{q.chosen ?? "未解答"}</span>　正解：
                    <span className="font-bold">{q.answer}</span>
                  </span>
                  <div className="ml-auto flex flex-wrap gap-2">
                    {/* 問題文は、解説を開いているときだけ並べて見られる */}
                    {explOpen && (
                      <Button
                        variant="secondary"
                        onClick={() => toggleQuestion(q.no)}
                        aria-expanded={open}
                        className="text-sm"
                      >
                        {open ? "問題文を閉じる" : "問題文を見る"}
                      </Button>
                    )}
                    {/*
                      aria-expanded ＝ 「この部品が開いているか」を読み上げソフトに伝える属性。
                      aria-controls で、開け閉めする中身（解説の本体）の id と結ぶ
                    */}
                    <Button
                      variant="secondary"
                      onClick={() => toggleExpl(q.no)}
                      aria-expanded={explOpen}
                      aria-controls={`q-${q.no}-body`}
                      className="text-sm"
                    >
                      {explOpen ? "解説を閉じる" : "解説を見る"}
                    </Button>
                  </div>
                </header>
                {/* 問題文を開いたときは、大きい画面では左に問題・右に解説を並べる。解説を閉じているときは中身を出さない */}
                <div id={`q-${q.no}-body`} hidden={!explOpen} className={open ? "grid gap-4 lg:grid-cols-2" : ""}>
                  {open && (
                    <div className="min-w-0 border-line lg:border-r lg:pr-4">
                      <QuestionView question={bodies[i]} number={q.no} fontScale={fontScale} />
                    </div>
                  )}
                  <div className="min-w-0">
                    {/* 「分類」「正解」（あなたの答えの ◯×）「解説」の見出しで区切って出す（2026-12-01。ExplanationView の説明） */}
                    <ExplanationView
                      questionKey={keys[i]}
                      fontScale={fontScale}
                      classification={bodies[i]}
                      yourAnswer={{ chosen: q.chosen, correct: q.correct }}
                      program={bodies[i]}
                    />
                    <QuestionFeedback
                      questionId={bodies[i].id}
                      access={feedback.access}
                      myScore={feedback.scores[bodies[i].id]}
                      onRated={feedback.setScore}
                    />
                  </div>
                </div>
              </Card>
            </div>
          );
        })}
      </section>

      {/* 次のステップ（解説のあと、いちばん下のボタンの上。すすめるものがなければ何も出ない） */}
      <RoadmapNextSteps steps={roadmapSteps} currentExam="fe" className="mt-8" />

      <div className="mt-8 flex flex-wrap gap-3">
        <LinkButton href={`/sets/${data.setId}`}>もう一度解く</LinkButton>
        {/* 解いたモード（模擬試験か練習か）の一覧へ戻る */}
        <LinkButton href={data.result.mode === "practice" ? "/practice" : "/mock"} variant="secondary">
          {data.result.mode === "practice" ? "練習" : "模擬試験"}の一覧へ
        </LinkButton>
        {attemptId && (
          <LinkButton href="/mypage" variant="secondary">
            マイページへ
          </LinkButton>
        )}
        {/*
          学習日記（M15）へのリンク。ログインして保存された結果（受験ID がある）にだけ出す
          （日記はログインした人だけが書けるため。ゲストの結果には出さない）。
          提出した日（日本の日付）を diaryDate で渡し、マイページの日記の欄（#study-diary）でその日を開く。
        */}
        {attemptId && (
          <LinkButton
            href={`/mypage?diaryDate=${jstDate(new Date(data.submittedAt))}#study-diary`}
            variant="secondary"
            data-testid="result-diary-link"
          >
            <span aria-hidden="true">✎ </span>日記に書く
          </LinkButton>
        )}
      </div>

      {/*
        差し込む枠（G-5。2026-12-07 から結果の画面にも）：対策の本の紹介（PR）。点数・解説・次のステップより下の、いちばん下に置く
        （勉強のじゃまをせず、広告を答えと見まちがえないため）。目安に届いていなければテキスト、届いていれば問題集から出す（packages/ui/src/PromoSlot.tsx）
      */}
      <PromoSlot placement="result-below" exam="fe" passed={data.result.passed === true} className="mt-10" />
    </main>
  );
}

/**
 * 「この分野を記事で復習する」に出す分野と記事を選ぶ（M-1。決め方はファイルの先頭の説明と packages/roadmap/src/review.ts）。
 *
 * 分野は細かい分野（subCategory。18個）で数えます。大きな分野（アルゴリズム・セキュリティの2つ）では粗すぎて、
 * どの記事を読めばよいかが決まらないためです。記事は問題のページと同じ pickArticlesForSubCategory で選びます
 * （合う記事のない分野〈文字列処理など〉は、大きな分野の代わりの記事になる）。代わりの記事を決めるのに大きな分野が要るので、
 * 問題の本文（bodies）から「細かい分野 → 大きな分野」を引きます（本文には正解・解説は入っていない）。
 * まちがえた問題の論点も細かい分野で数えるので、missed にも同じ並びを渡します（もう出した分野は pickReviewGroups が外す）。
 *
 * @param stats 細かい分野ごとの正答数（採点の結果の bySubCategory）
 * @param bodies 出題した問題の本文（category と subCategory だけを使う）
 * @returns 出す分野と記事（0〜3個）
 */
function reviewGroupsOf(
  stats: readonly CategoryStat<SubCategory>[],
  bodies: readonly { category: Category; subCategory: SubCategory }[],
) {
  const categoryOf = new Map(bodies.map((b) => [b.subCategory, b.category]));
  const areas: ReviewArea[] = stats.map((s) => ({
    key: s.key,
    label: SUB_CATEGORY_LABELS[s.key],
    correct: s.correct,
    total: s.total,
    links: pickArticlesForSubCategory(s.key, categoryOf.get(s.key) ?? "algorithm").map((a) => ({
      href: `/articles/${a.slug}`,
      title: a.title,
    })),
  }));
  return pickReviewGroups({ areas, missed: areas });
}

/**
 * 「次にやること」の欄（2026-11-26）。得点のすぐ下に置き、結果を見た人が次に何をすればよいかを示す。
 *
 *   - 間違えた問題があれば、いちばん目立つボタンで「間違えた○問の解説を見る」（復習がいちばん大事なため）
 *   - 次の回があれば「次の回を解く」。全問正解のときは、これをいちばん目立つボタンにする
 *   - 「もう一度解く」「一覧へ」（以前はページの最後にしかなかったもの。最後にも残している）
 *
 * @param props.wrongCount 不正解（未解答を含む）の問題の数
 * @param props.onShowWrong 「間違えた問題の解説を見る」を押したときの処理（絞り込みと画面の移動は ResultView が行う）
 * @param props.setId 今解いた回の ID（「もう一度解く」のリンク先）
 * @param props.mode 今解いた回のモード（一覧のリンク先と、ボタンの文字に使う）
 * @param props.next 次の回。最後の回なら null（「次の回を解く」を出さない）
 */
function NextSteps({
  wrongCount,
  onShowWrong,
  setId,
  mode,
  next,
}: {
  wrongCount: number;
  onShowWrong: () => void;
  setId: string;
  mode: ResultData["result"]["mode"];
  next: SetRef | null;
}) {
  const listLabel = mode === "practice" ? "練習" : "模擬試験";
  return (
    <Card as="section" className="mb-8" aria-labelledby="next-steps-title" data-testid="next-steps">
      <h2 id="next-steps-title" className="section-title mb-3">
        次にやること
      </h2>
      <p className="mb-4 text-sm text-sub">
        {wrongCount > 0
          ? "まず、間違えた問題の解説を読んで、どこで考えがずれたかを確かめるのがおすすめです。"
          : "全問正解です。次の回で、ほかの分野の問題も解いてみましょう。"}
      </p>
      {/* スマホ幅ではボタンを縦に並べて横幅いっぱいに、広い画面では横に並べる */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {wrongCount > 0 && (
          <Button onClick={onShowWrong} className="w-full sm:w-auto">
            間違えた{wrongCount}問の解説を見る
          </Button>
        )}
        {next && (
          <LinkButton
            href={`/sets/${next.id}`}
            variant={wrongCount > 0 ? "secondary" : "primary"}
            className="w-full sm:w-auto"
            data-testid="next-set-link"
          >
            次の回を解く（{next.title}）
          </LinkButton>
        )}
        <LinkButton href={`/sets/${setId}`} variant="secondary" className="w-full sm:w-auto">
          もう一度解く
        </LinkButton>
        <LinkButton href={mode === "practice" ? "/practice" : "/mock"} variant="secondary" className="w-full sm:w-auto">
          {listLabel}の一覧へ
        </LinkButton>
      </div>
    </Card>
  );
}

/**
 * 得点のカード。
 * 模擬試験は「得点 / 1000点」と、合格ライン（600点）に届いたか・あと何点かを大きく表示し、
 * 合格ラインの位置に印を付けた棒で、今の得点との差が一目で分かるようにします。
 * 練習は点数を付けない決まり（shared/grading.ts）なので、正解数だけを表示します。
 *
 * @param props.result 採点の結果
 * @param props.durationSec かかった時間（秒）
 */
function ScoreCard({ result, durationSec }: { result: ResultData["result"]; durationSec: number }) {
  /*
    模擬試験のときだけ、点数・満点・合格ラインがそろっている（練習は null）。
    ここで1つにまとめておくと、下の表示で「null かもしれない」を何度も確かめずに済みます。
  */
  const points =
    result.score !== null && result.maxScore !== null && result.passLine !== null
      ? { score: result.score, max: result.maxScore, passLine: result.passLine }
      : null;
  const isPoints = points !== null;

  return (
    <Card as="section" className="mb-8" aria-labelledby="score-title" data-testid="score">
      <h2 id="score-title" className="section-title mb-2">
        得点
      </h2>
      {/* num-display ＝ 大きな数字の決まり（字の幅をそろえ、字の間を少し詰める。packages/ui/src/brand.css。2026-12-05） */}

      {points ? (
        <>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
            <p className="num-display text-5xl text-navy">
              {points.score}
              <span className="text-xl font-normal tracking-normal text-sub"> / {points.max}点</span>
            </p>
            {/* 合否は色だけでなく、◯／▲ の記号と文字で示す */}
            <p
              className={`rounded-md border-2 px-3 py-1 text-lg font-bold ${
                result.passed ? "border-ok bg-green-50 text-ok" : "border-ng bg-red-50 text-ng"
              }`}
            >
              {result.passed
                ? `◯ 合格ライン（${points.passLine}点）に到達しました`
                : `▲ 合格ライン（${points.passLine}点）まで、あと${result.pointsToPass}点です`}
            </p>
          </div>

          {/*
            得点の棒。合格ラインの位置に縦の線を引きます。
            数字は上に文字で書いてあるので、この棒は見た目の補助として aria-hidden（読み上げない）にしています。
          */}
          <div aria-hidden="true" className="mt-5 mb-1">
            <div className="relative h-4 rounded-full bg-bg">
              <div
                className={`h-4 rounded-full ${result.passed ? "bg-ok" : "bg-ng"}`}
                style={{ width: `${(points.score / points.max) * 100}%` }}
              />
              <div
                className="absolute -top-1 h-6 w-0.5 bg-ink"
                style={{ left: `${(points.passLine / points.max) * 100}%` }}
              />
            </div>
            <div className="relative h-5 text-xs text-sub">
              <span
                className="absolute -translate-x-1/2 whitespace-nowrap"
                style={{ left: `${(points.passLine / points.max) * 100}%` }}
              >
                合格ライン {points.passLine}点
              </span>
            </div>
          </div>
        </>
      ) : (
        <p className="num-display text-5xl text-navy">
          {result.correctCount}
          <span className="text-xl font-normal tracking-normal text-sub"> / {result.total}問 正解</span>
        </p>
      )}

      {/* dl ＝ 「項目名（dt）と値（dd）」の組を並べるときの HTML の要素 */}
      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-3">
        {isPoints && (
          <div className="flex items-baseline gap-2">
            <dt className="text-sm text-sub">正解した問題</dt>
            <dd className="text-lg font-bold tabular-nums">
              {result.correctCount} / {result.total}問
            </dd>
          </div>
        )}
        <div className="flex items-baseline gap-2">
          <dt className="text-sm text-sub">かかった時間</dt>
          <dd className="text-lg font-bold tabular-nums">{formatDuration(durationSec)}</dd>
        </div>
      </dl>

      {isPoints && (
        <p className="mt-3 text-sm text-sub">
          本番の試験は IRT（項目応答理論。問題ごとの難しさなどをもとに点数を出す方法）で採点されるため、この点数は目安です。
        </p>
      )}
    </Card>
  );
}

/**
 * 分野別の正答数・正答率を、棒と数字で表示する。
 * 棒は見た目の補助で、正答数と正答率は文字でも書きます（棒だけだと、読み上げソフトや色の見分けに頼ることになるため）。
 *
 * @param props.title 見出し
 * @param props.stats 分野ごとの集計（shared/grading.ts の tally の結果）
 * @param props.label 分野のキーから、表示する日本語を返す関数
 */
function StatBars<K extends string>({
  title,
  stats,
  label,
}: {
  title: string;
  stats: CategoryStat<K>[];
  label: (key: K) => string;
}) {
  return (
    <Card>
      <h3 className="mb-3 font-bold">{title}</h3>
      <ul className="space-y-3">
        {stats.map((s) => {
          const percent = Math.round(s.rate * 100);
          return (
            <li key={s.key}>
              <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                <span>{label(s.key)}</span>
                <span className="tabular-nums">
                  {s.correct} / {s.total}問　<span className="font-bold">{percent}%</span>
                </span>
              </div>
              <div aria-hidden="true" className="h-2.5 rounded-full bg-bg">
                <div className="h-2.5 rounded-full bg-navy" style={{ width: `${percent}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
