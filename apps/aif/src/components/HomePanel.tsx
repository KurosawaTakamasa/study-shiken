"use client";
/*
  ================================================================
  HomePanel：トップのヒーローのすぐ下の「あなたの欄」（2026-12-06 開発者の依頼「ホームがホームっぽくないので、
  ログインしていれば いま取り組んでいる試験、ログアウトであればログインや登録を促す」。docs/design/brand.md の 11章）
  ================================================================
  ログインの状態に合わせて、共通の部品（packages/ui/src/HomeWelcome.tsx）の3つの形のどれかを出します。
    確かめている間     … HomeSkeleton（どちらの形ともつかない骨組み）
    ログインしていない … HomeGuestPanel（登録するとできること・「無料で登録」「ログイン」「先に問題を解いてみる」）
    ログインしている   … HomeMemberPanel（あいさつ・連続学習日数・続きから・最近の結果・次にやること）

  ■ 人ごとのデータは、ブラウザで読む
    トップのページは、だれが見ても同じ HTML をサーバーで作っています（キャッシュされる）。
    人ごとの記録をサーバーで読んで HTML に入れると、別の人にその記録が見えてしまうおそれがあるので、
    この部品（"use client" ＝ ブラウザで動く部品）が、ページを開いたあとに API から本人の分だけを読みます。
    API は毎回ログインを確かめ、本人の記録だけを返します（CLAUDE.md のルール2。ここでは何も変えていない）。

  ■ 使う API
    getAifMyStats（fetchMyStats）         … 受験の履歴・苦手な分野・連続学習日数（マイページと同じ）
    listAifInProgress（fetchInProgress） … 本人の「解いている途中の回」の一覧（2026-12-06 に足した API）
      前は、模擬試験の6回と苦手な分野の1回にだけ、回ごとの getAifResume を聞いていました（全部の回に聞くと多すぎるため）。
      今は一覧を1回で読むので、どの回の途中でも出せます。1つめを大きく、2つめから3つまでを小さな行で出します
      （packages/ui の InProgressResume）。API が返すのは答えた数と全部の数だけで、選んだ答えの中身・正解・解説は入りません。
*/

import Link from "next/link";
import { useEffect, useState } from "react";

import { setHomeMember } from "@study-shiken/ui/display-prefs";
import { HomeGuestPanel, HomeMemberPanel, HomeSkeleton } from "@study-shiken/ui/HomeWelcome";
import { Icon } from "@study-shiken/ui/icons";
import { InProgressResume } from "@study-shiken/ui/InProgress";

import type { SetRef } from "@/components/mypage/MyPageView";
import { buttonClass } from "@/components/ui/Button";
import { fetchInProgress, fetchMyStats, type MyStatsWithStreak } from "@/lib/aif-backend";
import { useAuthStatus } from "@/lib/use-auth-status";

import type { InProgressItem } from "../../../fe/shared/in-progress";

/** ログインしている人の欄に出すもの（読み終わるまでは null） */
type MemberData = {
  stats: MyStatsWithStreak;
  /** 解いている途中の回（最後に触った順。なければ空） */
  inProgress: InProgressItem[];
};

/**
 * 日時（ISO の文字列）を「12月6日」の形にする。
 *
 * @param iso 日時
 * @returns 月と日
 */
function monthDay(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

/**
 * トップの「あなたの欄」。
 *
 * @param props.sets 回の一覧（ID・種類・分野・番号・名前だけ。サーバーの loadSets から作ったもの）
 */
export function HomePanel({ sets }: { sets: SetRef[] }) {
  const status = useAuthStatus();
  const [data, setData] = useState<MemberData | null>(null);
  const [error, setError] = useState(false);

  /*
    ログインしているかが分かったら、<html> の印（home-member）を付け外しする。
    印があると、この欄がヒーローより上に出て、ヒーローは題名と短い一文だけになる（packages/ui/src/mobile.css の 7章）。
  */
  useEffect(() => {
    if (status === "authenticated") setHomeMember(true);
    if (status === "unauthenticated") setHomeMember(false);
  }, [status]);

  // ログインしていると分かったら、本人の成績と、続きから再開できる回を読む
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false; // 読み終わる前に画面を離れたら、結果を使わない
    (async () => {
      try {
        // Promise.all ＝ 2つの通信を同時に始め、両方が終わるのを待つ（1つずつ待つより早い）。
        // 途中の回が読めなくても欄全体が出なくならないよう、失敗したら「途中なし」として扱う
        const [stats, inProgress] = await Promise.all([fetchMyStats(), fetchInProgress().catch(() => [])]);
        if (!cancelled) setData({ stats, inProgress });
      } catch {
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, sets]);

  if (status === "configuring") return <HomeSkeleton />;
  if (status === "unauthenticated") {
    const first = sets.find((s) => s.mode === "mock");
    return (
      <HomeGuestPanel
        registerHref="/login?tab=signup"
        loginHref="/login"
        startHref={first ? `/sets/${first.id}` : "/mock"}
        startLabel={first ? `先に${first.title}を解いてみる` : undefined}
      />
    );
  }
  // 読み込みに失敗したときは、欄の代わりにマイページへの案内だけを出す（トップの残りはそのまま使える）
  if (error) {
    return (
      <HomeMemberPanel>
        <p className="text-sub">
          記録を読み込めませんでした。
          <Link href="/mypage" className="font-bold text-navy underline underline-offset-4">
            マイページ
          </Link>
          でもう一度お試しください。
        </p>
      </HomeMemberPanel>
    );
  }
  if (!data) return <HomeSkeleton />;

  const { stats, inProgress } = data;
  const resume = inProgress.length > 0;
  const byId = new Map(sets.map((s) => [s.id, s]));
  const recent = stats.history.slice(0, 3);
  const nextMock = sets.find((s) => s.mode === "mock" && stats.bestRateBySet[s.id] === undefined);
  const weakPractice =
    stats.weakestDomain === null ? undefined : sets.find((s) => s.mode === "practice" && s.domain === stats.weakestDomain);
  const streak = stats.streak;

  return (
    <HomeMemberPanel
      sub={
        <span className="inline-flex items-center gap-1.5" data-testid="home-streak">
          <Icon name="flame" size={18} className="text-accent-ink" />
          連続学習 <b className="text-ink">{streak.current}日</b>
          <span>（{streak.studiedToday ? "今日は済み" : "今日はまだ"}）</span>
        </span>
      }
    >
      <div className="space-y-5">
        {/* 続きから：途中で閉じた回があれば、いちばん目立つボタンにする（2つめからは小さな行） */}
        <InProgressResume items={inProgress} />

        {/* 最近の結果（新しい順に3つまで） */}
        <div>
          <h3 className="text-sm font-bold text-sub">最近の結果</h3>
          {recent.length === 0 ? (
            <p className="mt-1 text-sm text-sub">まだ解いた回はありません。下の「次にやること」から始めましょう。</p>
          ) : (
            <ul className="mt-1 divide-y divide-line" data-testid="home-recent">
              {recent.map((h) => (
                <li key={h.id} className="flex items-baseline justify-between gap-3 py-2">
                  <span className="min-w-0 truncate">{byId.get(h.setId)?.title ?? h.setId}</span>
                  <span className="shrink-0 text-sm text-sub">
                    {monthDay(h.submittedAt)}・<b className="text-base text-ink">{h.rate}%</b>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 次にやること（マイページと同じ決め方：苦手な分野の練習と、まだ解いていない模擬試験） */}
        {(weakPractice || nextMock) && (
          <div>
            <h3 className="text-sm font-bold text-sub">次にやること</h3>
            <div className="mt-2 flex flex-wrap gap-3">
              {weakPractice && stats.weakestDomain !== null && (
                <Link href={`/sets/${weakPractice.id}`} className={buttonClass(resume ? "secondary" : "primary", "md")}>
                  苦手な分野{stats.weakestDomain}を練習する
                </Link>
              )}
              {nextMock && (
                <Link href={`/sets/${nextMock.id}`} className={buttonClass(resume || weakPractice ? "secondary" : "primary", "md")}>
                  {nextMock.title}を解く
                </Link>
              )}
            </div>
          </div>
        )}
        <Link href="/mypage" className="inline-flex min-h-11 items-center gap-0.5 text-sm font-bold text-navy hover:underline">
          マイページで成績を見る
          <Icon name="chevron" size={18} />
        </Link>
      </div>
    </HomeMemberPanel>
  );
}
