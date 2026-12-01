"use client";
/*
  ================================================================
  DailyScreen：今日のおすすめ問題を解く画面（M11）
  ================================================================
  "use client" ＝ ブラウザで動く部品。ログイン状態によって出す問題と採点の API が変わり、
  ボタンを押すたびにサーバーとやり取りするためです。

  ■ 画面の流れ
    ログイン状態が分かる → getDailyQuestion で今日の1問を受け取る → 答えを選んで「解答する」
    → 正誤と解説（トレース表つき） → 続けて解く画面への案内

  ■ だれが、どの API で採点するか（src/lib/api.ts の submitDailyAnswer）
    ログインした人 … submitSingle（1問ずつモードと同じ。記録・連続学習日数・克服済みが残る）
    ゲスト         … submitDailyQuestion（記録は残らない。今日の問題でなければサーバーが断る）

  ■ 正解・解説について
    問題を受け取る時点では、正解・解説はブラウザに届きません。採点のあとにだけ届きます（CLAUDE.md の「絶対に守るルール」1）。
*/

import { useEffect, useState } from "react";

import type { DailyQuestionResponse } from "../../../shared/daily-question";
import { FontScaleSlider } from "@/components/exam/FontScaleSlider";
import { AnswerButtons } from "@/components/question/AnswerButtons";
import { AnswerFeedback } from "@/components/question/AnswerFeedback";
import { QuestionView } from "@/components/question/QuestionView";
import { Button, LinkButton } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Card";
import { fetchDailyQuestion, submitDailyAnswer, type SingleResult } from "@/lib/api";
import { dailyMetaText, dailyReasonText, dailyTodayText } from "@/lib/daily-question-text";
import { useFontScale } from "@/lib/font-scale";
import { useAuthStatus } from "@/lib/use-auth-status";
import { useMounted } from "@/lib/use-mounted";
import type { Choice } from "@/types/question";

/** 問題を受け取る部分の状態 */
type LoadState = { kind: "loading" } | { kind: "ready"; res: DailyQuestionResponse } | { kind: "error"; message: string };

/** 今日のおすすめ問題を解く画面 */
export function DailyScreen() {
  const mounted = useMounted();
  const rawStatus = useAuthStatus();
  const authStatus = mounted ? rawStatus : "configuring";
  const signedIn = authStatus === "authenticated";

  const [load, setLoad] = useState<LoadState>({ kind: "loading" });
  const [reloadCount, setReloadCount] = useState(0); // 「もう一度読み込む」で増やし、useEffect をやり直させる
  const [chosen, setChosen] = useState<Choice | null>(null);
  const [result, setResult] = useState<SingleResult | null>(null); // 採点の結果（解答する前は null）
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [fontScale, setFontScale] = useFontScale();

  /*
    ログイン状態が分かってから、今日の1問を受け取る（DailyQuestionCard と同じ理由）。
    ログイン・ログアウトしたときや「もう一度読み込む」を押したときは、解答の途中の状態も消して受け取り直す。
  */
  useEffect(() => {
    if (authStatus === "configuring") return;
    let cancelled = false;
    fetchDailyQuestion()
      .then((res) => {
        if (cancelled) return;
        setLoad({ kind: "ready", res });
        setChosen(null);
        setResult(null);
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoad({ kind: "error", message: (e as Error).message });
      });
    return () => {
      cancelled = true;
    };
  }, [authStatus, reloadCount]);

  /** 選んだ答えを送って採点を受ける */
  async function answer(questionId: string) {
    if (!chosen || busy) return;
    setBusy(true);
    setSubmitError("");
    try {
      setResult(await submitDailyAnswer(questionId, chosen));
    } catch (e) {
      // 0時をまたいだあとなどで断られたときも、サーバーの文（読み込み直しの案内）をそのまま出す
      setSubmitError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // ---------------------------------------------------------------
  // 表示
  // ---------------------------------------------------------------

  /*
    ■ 読み込み中の文に高さを取っておく（min-h-[70vh]。2026-12-01 の UI の点検）
      読み込み中の文（1行）が、あとで問題文・選択肢（画面の大部分の高さ）に置き換わると、
      その下のフッターなどが一気に押し下げられ、画面がガクッと動きます（CLS ＝ 表示のずれの量。Lighthouse で 0.39 だった）。
      そこで、読み込み中から、問題が入るのと同じくらいの高さ（画面の高さの70%）を取っておきます。
      min-h は「少なくともこの高さ」という意味なので、問題が出たあとの見た目は変わりません。
  */
  if (load.kind === "loading") {
    return (
      <p role="status" className="min-h-[70vh] text-sub">
        読み込んでいます…
      </p>
    );
  }

  if (load.kind === "error") {
    return (
      <Notice kind="error" title="今日のおすすめ問題を読み込めませんでした">
        <p className="mb-3">{load.message}</p>
        <Button
          variant="secondary"
          onClick={() => {
            setLoad({ kind: "loading" });
            setReloadCount((n) => n + 1);
          }}
        >
          もう一度読み込む
        </Button>
      </Notice>
    );
  }

  const { res } = load;
  const question = res.question;
  const todayText = dailyTodayText(res);

  return (
    <section aria-labelledby="daily-question-heading">
      <h2 id="daily-question-heading" className="sr-only">
        問題
      </h2>
      <div className="mb-3 text-sm">
        <p className="font-bold" data-testid="daily-meta">
          {dailyMetaText(res)}
        </p>
        <p className="mt-1 text-sub" data-testid="daily-reason">
          {dailyReasonText(res, signedIn)}
        </p>
        {todayText && !result && (
          <p className="mt-1 font-bold" data-testid="daily-today">
            ✓ {todayText}。もう一度解くこともできます。
          </p>
        )}
      </div>

      {/* 文字の大きさのスライダー（1問ずつモードと同じく、navy の帯の上に置く） */}
      <div className="mb-3 flex justify-end">
        <div className="rounded-md bg-navy px-3 py-1.5 text-white">
          <FontScaleSlider value={fontScale} onChange={setFontScale} />
        </div>
      </div>

      <article className="mb-4 rounded-lg border border-line bg-paper p-4 shadow-sm sm:p-6" data-question-id={question.id}>
        <QuestionView question={question} fontScale={fontScale} />
      </article>

      <AnswerButtons
        optionCount={question.optionCount}
        chosen={result ? result.chosen : chosen}
        disabled={result !== null || busy}
        onChoose={setChosen}
        headingId="daily-answer-heading"
      />

      {!result ? (
        <div className="mb-6">
          <Button size="lg" className="w-full sm:w-auto" onClick={() => void answer(question.id)} disabled={!chosen || busy}>
            {busy ? "採点しています…" : "解答する"}
          </Button>
          {!chosen && <p className="mt-2 text-sm text-sub">選択肢から答えを1つ選ぶと、解答できます。</p>}
          {submitError && (
            <Notice kind="error" className="mt-3">
              <p>{submitError}</p>
            </Notice>
          )}
        </div>
      ) : (
        <AnswerFeedback result={result} fontScale={fontScale} question={question} actions={<NextActions signedIn={signedIn} />} />
      )}
    </section>
  );
}

/**
 * 解いたあとの案内。明日は別の問題が出ることと、続けて解ける画面へのリンク。
 *
 * @param props.signedIn ログインしているか（ゲストには、ログインすると記録が残ることを案内する）
 */
function NextActions({ signedIn }: { signedIn: boolean }) {
  if (signedIn) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-sub">明日は、また別の問題をおすすめします。続けて解くなら、1問ずつで分野を選べます。</p>
        <LinkButton href="/single" size="lg" className="w-full sm:w-auto">
          1問ずつで続けて解く
        </LinkButton>
      </div>
    );
  }
  return (
    <Notice kind="info" title="ログインすると、苦手な分野からおすすめします">
      <p className="mb-3">
        ゲストの解答は記録に残りません。無料で登録すると、解いた記録から正答率の低い分野を求めて、毎日1問おすすめします。
      </p>
      <div className="flex flex-wrap gap-2">
        <LinkButton href="/login?next=/daily">ログイン・新規登録</LinkButton>
        <LinkButton href="/sets/mock-01" variant="secondary">
          模擬試験 第1回を解く
        </LinkButton>
      </div>
    </Notice>
  );
}
