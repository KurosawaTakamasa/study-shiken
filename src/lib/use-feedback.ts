/*
  ================================================================
  useFeedback：誤り報告・評価の欄（M10）で使う「今の人の状態」と「前につけた星」
  ================================================================
  解説の下に出す報告・評価の欄（src/components/feedback/QuestionFeedback.tsx）は、
  結果画面では20問分ならびます。問題ごとに「前につけた星」を読みに行くと、
  同じ問い合わせを20回することになるので、画面の上のほうでこのフックを1回だけ使い、
  結果を各問題の欄に渡します。

  返すもの：
    access … "loading"（確かめ中）・"guest"（ログインしていない）・"member"（ログインしている）
    scores … 問題ID → 前につけた星の数
    setScore … 星をつけ直したときに、画面の表示を新しい星にする

  ■ ここでの「ログインしているか」は、表示を出し分けるためだけ
    「フォームを出すか、ログインの案内を出すか」を決めるためだけに使います。
    本当に送れるかは、サーバー（Lambda createReport・rateQuestion）が確かめます。
    （2026-11-16 に有料プランをやめるまでは、ここで「有料会員か」も読んでいました）
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import { useCallback, useEffect, useState } from "react";

import { fetchMyRatings } from "@/lib/api";

/** 今の人の状態 */
export type FeedbackAccess = "loading" | "guest" | "member";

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
  // 前につけた星（まだ読んでいなければ null）
  const [scores, setScores] = useState<Record<string, number> | null>(null);

  /*
    ログインしていれば、前につけた星を読む。
    cancelled は、読み込みの途中で画面を離れた（またはログアウトした）ときに、古い結果で書き換えないための目印です。
  */
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    (async () => {
      try {
        const mine = await fetchMyRatings();
        if (!cancelled) setScores(mine);
      } catch {
        // 読めなかったときは、星をつけていない状態で表示する（評価そのものは送れる）
        if (!cancelled) setScores({});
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
    setScores((prev) => ({ ...(prev ?? {}), [questionId]: score }));
  }, []);

  if (authStatus === "configuring") return { access: "loading", scores: {}, setScore };
  if (!signedIn) return { access: "guest", scores: {}, setScore };
  // 星を読み終えるまでは "loading"（フォームを出してから星が変わって、画面がちらつかないように）
  return { access: scores ? "member" : "loading", scores: scores ?? {}, setScore };
}
