"use client";
/*
  ================================================================
  DailyQuestionCard：トップページの「今日のおすすめ問題」のカード（M11）
  ================================================================
  今日のおすすめ問題の分野・難易度と、選んだ理由を出し、/daily（解く画面）へ案内します。
  問題文そのものはここでは出しません（トップページを短く保つため。解くのは /daily）。

  "use client" ＝ ブラウザで動く部品。ログイン状態によって選ぶ問題が変わり（苦手分野から／日替わり）、
  getDailyQuestion を呼ぶ必要があるためです。

  ■ 読み込めなかったとき
    カードの中に短い文を出し、/daily へのリンクは残します（/daily で読み直せるように）。
    トップページのほかの部分には影響させません。
*/

import { useEffect, useState } from "react";

import type { DailyQuestionResponse } from "../../../shared/daily-question";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { fetchDailyQuestion } from "@/lib/api";
import { dailyMetaText, dailyReasonText, dailyTodayText } from "@/lib/daily-question-text";
import { useAuthStatus } from "@/lib/use-auth-status";
import { useMounted } from "@/lib/use-mounted";

/** 読み込み中に出す説明の文（ログインしているかどうかに関係なく正しいことだけを書く） */
const DAILY_LOADING_TEXT = "模擬試験の問題から、毎日1問を選んでいます。解き進めると、苦手な分野から選びます。";

/** カードの状態 */
type State = { kind: "loading" } | { kind: "ready"; res: DailyQuestionResponse } | { kind: "error" };

/** トップページの「今日のおすすめ問題」のカード */
export function DailyQuestionCard() {
  const mounted = useMounted();
  const rawStatus = useAuthStatus();
  // ハイドレーション（サーバーの HTML とブラウザの表示の食い違い）を避けるため、描き終わるまではログイン状態を読まない
  const authStatus = mounted ? rawStatus : "configuring";
  const signedIn = authStatus === "authenticated";
  const [state, setState] = useState<State>({ kind: "loading" });

  /*
    useEffect ＝ 画面を描いたあとに動かす処理。ここでは、ログイン状態が分かってから問題を受け取る。
    ログイン状態が分かる前に呼ぶと、ゲストとして呼んでしまい、ログインした人にも日替わりの問題が出るため。
    ログイン・ログアウトで状態が変わったら、もう一度受け取る。
  */
  useEffect(() => {
    if (authStatus === "configuring") return;
    let cancelled = false; // 受け取る前に状態が変わったら、古い結果で上書きしないための印
    fetchDailyQuestion()
      .then((res) => {
        if (!cancelled) setState({ kind: "ready", res });
      })
      .catch(() => {
        if (!cancelled) setState({ kind: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [authStatus]);

  return (
    <Card as="section" aria-labelledby="daily-card-heading" data-testid="daily-card">
      <h2 id="daily-card-heading" className="mb-1 text-lg font-bold text-navy">
        今日のおすすめ問題
      </h2>

      {/*
        読み込み中も、読み込んだあとと同じ形（太字の1行と、説明の文）を先に出しておきます（2026-11-29 の表示の速さの点検）。
        Lighthouse の LCP（いちばん大きな文や画像が出るまでの時間）は、あとから大きな文が出ると、その時刻で測ります。
        説明の文が問題を受け取ってから初めて出ると、遅いスマホの回線の想定で 4秒あまりかかっていました。
        同じ大きさの文を先に出しておけば、中身が入れかわっても、表示はすぐに終わったと見なされ、
        カードの高さも変わらないので、下の部分がずれません（CLS ＝ 表示のずれ）。
      */}
      {state.kind === "loading" && (
        <>
          <p className="font-bold text-sub">読み込んでいます…</p>
          <p className="mt-1 text-sm text-sub">{DAILY_LOADING_TEXT}</p>
        </>
      )}

      {state.kind === "error" && (
        <p className="mb-3 text-sm text-sub">今日のおすすめ問題を読み込めませんでした。解く画面で、もう一度読み込めます。</p>
      )}

      {state.kind === "ready" && (
        <>
          <p className="font-bold" data-testid="daily-card-meta">
            {dailyMetaText(state.res)}
          </p>
          <p className="mt-1 text-sm text-sub">{dailyReasonText(state.res, signedIn)}</p>
          {dailyTodayText(state.res) && (
            // 解いたかどうかは、色ではなく文字で伝える
            <p className="mt-1 text-sm font-bold" data-testid="daily-card-today">
              ✓ {dailyTodayText(state.res)}
            </p>
          )}
        </>
      )}

      <div className="mt-3">
        <LinkButton href="/daily">
          {state.kind === "ready" && state.res.todayResult ? "もう一度解く" : "今日の問題を解く"}
        </LinkButton>
      </div>
    </Card>
  );
}
