"use client";
/*
  ================================================================
  連続学習日数（M11。docs/spec/03-features.md 6章）
  ================================================================
  「🔥 ○日連続で学習中！」と最長記録を出し、毎日1問でも解いてもらうきっかけにする部品です。
  "use client" ＝ ブラウザで動く部品にする印です。ログイン状態と今日の日付を読むため、ブラウザで動かします。

  ■ だれに何を出すか（2026-11-17 開発者の決定：ログインした人だけ記録する）
    ログイン中の人 … 連続日数と最長記録。今日まだ解いていなければ「今日1問解くと○日連続」と案内する
    ゲスト         … 「ログインすると記録できます」という案内だけ（記録はサーバーに残すため）

  ■ 2つの見せ方（variant）
    "card"    … マイページ用（白いカード。ゲストには何も出さない。マイページにログインの案内があるため）
    "compact" … トップページ用（1行。ExamCountdown の compact とそろえた見た目）

  ■ 値の読み方
    サーバー（UserStats）の値を fetchMyStreak で読み、shared/streak.ts の displayStreak で
    「途切れていれば 0」に直してから表示します（DB の値は、解かない日が続いても変わらないため）。
    ハイドレーション（サーバーで作った HTML とブラウザの表示の食い違い）を避けるため、
    ExamCountdown と同じく useMounted が true になるまでは、日付もログイン状態も読みません。
*/

import Link from "next/link";
import { useEffect, useState } from "react";

import { jstDate } from "../../../shared/date";
import { displayStreak, type StreakState, type StreakView } from "../../../shared/streak";
import { StatRow } from "@study-shiken/ui/MobileParts";

import { Card } from "@/components/ui/Card";
import { fetchMyStreak } from "@/lib/api";
import { useAuthStatus } from "@/lib/use-auth-status";
import { useMounted } from "@/lib/use-mounted";

/**
 * 今の時刻で、画面に出す値を求める。
 * new Date() は呼ぶたびに結果が変わるので、部品の外に置きます（ExamCountdown.tsx の説明と同じ理由）。
 *
 * @param state サーバーから読んだ値（まだ解いていなければ null）
 * @returns 画面に出す値
 */
function streakNow(state: StreakState | null): StreakView {
  return displayStreak(state, jstDate(new Date()));
}

/**
 * 今日のおすすめ問題へのリンク（今日まだ解いていない人への案内に使う）。
 * 2026-11-22 に、1問ずつモード（/single）から今日のおすすめ問題（/daily）に変えた（開発者の指示）。
 * 分野を選ばずに、すぐ1問解いて連続日数をつなげられるようにするため。
 */
function SolveLink() {
  return (
    <Link href="/daily" className="text-sm text-navy underline">
      今日のおすすめ問題を解く
    </Link>
  );
}

/**
 * 連続日数の本文。色だけに頼らず、文章で状態が分かるようにしています。
 *
 * @param props.view displayStreak の結果
 * @param props.large 数字を大きくするか（マイページ用）
 */
function StreakText({ view, large }: { view: StreakView; large: boolean }) {
  // 数字の色は navy（オレンジの accent は白い背景との差が小さく、読みにくい人がいるため）
  const numberClass = large ? "mx-1 text-4xl font-bold text-navy" : "mx-1 text-2xl font-bold text-navy";

  // まだ連続していない（初めて・途切れた）
  if (view.current === 0) {
    return (
      <>
        <p aria-live="polite">今日から連続学習を始めましょう。</p>
        <p className="mt-1 text-sm text-sub">1日1問でも解けば、連続日数が記録されます。</p>
      </>
    );
  }

  return (
    <>
      <p aria-live="polite">
        {/* 炎の絵文字は飾りなので、読み上げソフトには読ませない（aria-hidden） */}
        <span aria-hidden="true">🔥</span>
        <span className={numberClass} data-testid="study-streak-days">
          {view.current}
        </span>
        日連続で学習中！
      </p>
      <p className="mt-1 text-sm text-sub">
        {view.studiedToday
          ? `今日の学習は記録済みです。明日も解くと${view.current + 1}日連続になります。`
          : `今日1問解くと、${view.ifStudyToday}日連続になります。`}
      </p>
    </>
  );
}

/**
 * 連続学習日数の表示。
 *
 * @param props.variant "card"（マイページ用。初期値）か "compact"（トップページ用）か
 *                      "row"（マイページのスマホ・タブレットの見た目用。数字の行＋右の「今日は済み／まだ」の札。2026-12-06）
 */
export function StudyStreak({ variant = "card" }: { variant?: "card" | "compact" | "row" }) {
  // ログイン状態は、ブラウザで表示が始まってから読む（ExamCountdown.tsx と同じ書き方）
  const mounted = useMounted();
  const rawStatus = useAuthStatus();
  const authStatus = mounted ? rawStatus : "configuring";
  const signedIn = authStatus === "authenticated";

  /*
    useState ＝ 部品の中で「変わる値」を覚えておくフック。
    state … サーバーから読んだ値。読み込み中は undefined、まだ解いていなければ null
    error … 読み込めなかったか
  */
  const [state, setState] = useState<StreakState | null | undefined>(undefined);
  const [error, setError] = useState(false);

  /*
    ログインしている人は、サーバーから連続日数を読む（useEffect ＝ 表示が終わったあとに動かす処理）。
    cancelled と後片づけで値を消す理由は、ExamCountdown.tsx と同じです
    （画面を離れたあとに古い結果を出さない・別の人がログインしたときに前の人の値を出さない）。
  */
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetchMyStreak()
      .then((s) => {
        if (!cancelled) setState(s);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
      setState(undefined);
      setError(false);
    };
  }, [signedIn]);

  // ---- 数字の行（スマホの見た目のマイページ用）。読み込み中・失敗・ゲストのときは、何も出さない（下のカードの代わりではなく、上の要約なので） ----
  if (variant === "row") {
    if (!signedIn || error || state === undefined) return null;
    const row = streakNow(state);
    return (
      <StatRow
        icon="flame"
        label={`連続学習（最長 ${row.longest}日）`}
        value={`${row.current}日`}
        badge={row.studiedToday ? "今日は済み" : "今日はまだ"}
        badgeTone={row.studiedToday ? "done" : "todo"}
        testId="study-streak-row"
      />
    );
  }

  // ---- ゲスト ----
  if (authStatus === "unauthenticated") {
    // マイページにはログインの案内が別にあるので、カードの形では何も出さない
    if (variant === "card") return null;
    return (
      <section
        aria-label="連続学習日数"
        data-testid="study-streak"
        className="rounded-md border border-line bg-paper px-4 py-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-sm">
            <span aria-hidden="true">🔥 </span>ログインすると、毎日の連続学習日数を記録できます。
          </p>
          <Link href="/login?next=/" className="text-sm text-navy underline">
            ログイン・新規登録（無料）
          </Link>
        </div>
      </section>
    );
  }

  // ---- 読み込み中・読み込みの失敗 ----
  // 連続日数はおまけの表示なので、読めなかったときは目立たない一文だけにする
  if (!signedIn || error || state === undefined) {
    /*
      トップページ（compact）では、読み込み中も「読み込んでいます…」ではなく、連続学習日数の説明を出す（2026-11-29）。
      トップの最初の HTML（検索エンジンが読むもの）に「読み込んでいます…」が並ぶと、中身の薄いページに見えるため。
      ログイン状態が分かったら、日数やログインの案内に入れかわる。
    */
    const message = error
      ? "連続学習日数を読み込めませんでした。"
      : variant === "compact"
        ? "1日に1問以上解くと、連続学習日数が記録されます。"
        : "連続学習日数を読み込んでいます…";
    if (variant === "card") {
      return (
        <Card as="section" aria-label="連続学習日数" data-testid="study-streak">
          <p className="text-sm text-sub">{message}</p>
        </Card>
      );
    }
    return (
      <section
        aria-label="連続学習日数"
        data-testid="study-streak"
        className="rounded-md border border-line bg-paper px-4 py-3"
      >
        <p className="text-sm text-sub">{message}</p>
      </section>
    );
  }

  const view = streakNow(state);

  // ---- トップページ用（1行） ----
  if (variant === "compact") {
    return (
      <section
        aria-label="連続学習日数"
        data-testid="study-streak"
        className="rounded-md border border-line bg-paper px-4 py-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div>
            <StreakText view={view} large={false} />
          </div>
          {!view.studiedToday && <SolveLink />}
        </div>
      </section>
    );
  }

  // ---- マイページ用（カード） ----
  return (
    <Card as="section" aria-labelledby="study-streak-title" data-testid="study-streak">
      <h2 id="study-streak-title" className="section-title mb-3">
        連続学習日数
      </h2>
      <div className="text-lg">
        <StreakText view={view} large />
      </div>
      <p className="mt-2 text-sm text-sub" data-testid="study-streak-longest">
        最長記録：{view.longest}日
      </p>
      {!view.studiedToday && (
        <p className="mt-2">
          <SolveLink />
        </p>
      )}
    </Card>
  );
}
