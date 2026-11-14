/*
  ================================================================
  useFeedback：誤り報告・評価の欄（M10）で使う「今の人の状態」と「前につけた星」
  ================================================================
  解説の下に出す報告・評価の欄（src/components/feedback/QuestionFeedback.tsx）は、
  結果画面では20問分ならびます。問題ごとに「有料会員か」「前につけた星」を読みに行くと、
  同じ問い合わせを20回することになるので、画面の上のほうでこのフックを1回だけ使い、
  結果を各問題の欄に渡します。

  返すもの：
    access … "loading"（確かめ中）・"guest"（ログインしていない）・"free"（無料会員）・"premium"（有料会員）
    scores … 問題ID → 前につけた星の数
    setScore … 星をつけ直したときに、画面の表示を新しい星にする

  ■ ここでの「有料会員か」は、表示を出し分けるためだけ
    本人の Entitlement を読んで判定しますが、これは「フォームを出すか、案内を出すか」を決めるためだけです。
    本当に送れるかは、サーバー（Lambda createReport・rateQuestion）が確かめます（CLAUDE.md の「絶対に守るルール」2）。
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import { useCallback, useEffect, useState } from "react";

import { isPremium } from "../../shared/entitlement";
import { fetchMyEntitlement, fetchMyRatings } from "@/lib/api";

/** 今の人の状態 */
export type FeedbackAccess = "loading" | "guest" | "free" | "premium";

/** 確かめた結果（ログインしている人の分だけを覚える） */
type Loaded = { access: "free" | "premium"; scores: Record<string, number> };

/**
 * 誤り報告・評価の欄に必要な状態を読む。
 *
 * @returns access（今の人の状態）、scores（前につけた星）、setScore（星を覚え直す関数）
 */
export function useFeedback(): {
  access: FeedbackAccess;
  scores: Record<string, number>;
  setScore: (questionId: string, score: number) => void;
} {
  // useAuthenticator ＝ Amplify UI のフック。ログイン状態（authStatus）を読める
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus]);
  const signedIn = authStatus === "authenticated";
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  /*
    ログインしていれば、権利と、前につけた星を読む。
    cancelled は、読み込みの途中で画面を離れた（またはログアウトした）ときに、古い結果で書き換えないための目印です。
  */
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    (async () => {
      try {
        const premium = isPremium(await fetchMyEntitlement(), new Date());
        // 無料会員は評価を送れないので、星を読む必要はない
        const scores = premium ? await fetchMyRatings() : {};
        if (!cancelled) setLoaded({ access: premium ? "premium" : "free", scores });
      } catch {
        // 読めなかったときは「無料会員」として案内だけを出す（送れるかはサーバーが決めるので、安全なほうに倒す）
        if (!cancelled) setLoaded({ access: "free", scores: {} });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  /*
    useCallback ＝ 関数を覚えておき、画面を描き直すたびに新しい関数を作らないようにするフック。
    各問題の欄に渡す関数が毎回変わると、欄がむだに描き直されるためです。
  */
  const setScore = useCallback((questionId: string, score: number) => {
    setLoaded((prev) => (prev ? { ...prev, scores: { ...prev.scores, [questionId]: score } } : prev));
  }, []);

  if (authStatus === "configuring") return { access: "loading", scores: {}, setScore };
  if (!signedIn) return { access: "guest", scores: {}, setScore };
  return { access: loaded?.access ?? "loading", scores: loaded?.scores ?? {}, setScore };
}
