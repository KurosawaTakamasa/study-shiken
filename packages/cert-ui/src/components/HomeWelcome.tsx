"use client";
/*
  ================================================================
  HomeWelcome：トップのヒーローのすぐ下の「あなたの欄」（AWS 認定 CLF・SAA・AIB と支援士で共通。2026-12-06）
  ================================================================
  開発者の依頼「ホームがホームっぽくないので、ログインしていれば いま取り組んでいる試験、
  ログアウトであればログインや登録を促す」に合わせた欄です。形の部品は packages/ui/src/HomeWelcome.tsx。

    確かめている間     … 骨組み（HomeSkeleton）
    ログインしていない … 登録・ログイン・先に問題を解いてみる（HomeGuestPanel）
    ログインしている   … おかえりなさい・連続学習・続きから・最近の結果・次にやること（HomeMemberPanel）

  ■ "use client" にして、ブラウザで読む理由
    トップのページは、だれが見ても同じ HTML をサーバーで作っています。人ごとの成績をサーバーで読んで HTML に入れると、
    キャッシュを通して別の人に見えてしまうおそれがあるため、成績はページを開いたあとにブラウザから API に聞きます。
    API は、ログインしている本人の分だけを返します（認可は API の側。ここでは変えていない）。

  ■ 「続きから」（2026-12-06 に、決めた回だけに聞くしくみから置きかえた）
    本人の「解いている途中の回」の一覧（fetchInProgress ＝ API の listCertInProgress）を1回だけ読みます。
    前は「まだ解いていない、いちばん前の模擬試験」1回分だけに聞いていたので、練習や別の回を途中でやめると出せませんでした。
    一覧は最後に触った順なので、1つめを大きく、2つめから3つまでを小さな行で出します（packages/ui の InProgressResume）。
    API が返すのは答えた数と全部の数だけで、選んだ答えの中身・正解・解説は入りません。
*/

import type { SetRef } from "@study-shiken/cert-core/next-set";
import { buttonClass } from "@study-shiken/ui/Button";
import { setHomeMember } from "@study-shiken/ui/display-prefs";
import { HomeGuestPanel, HomeMemberPanel, HomeSkeleton } from "@study-shiken/ui/HomeWelcome";
import { InProgressResume } from "@study-shiken/ui/InProgress";
import { Icon } from "@study-shiken/ui/icons";
import Link from "next/link";
import { useEffect, useState } from "react";

import type { InProgressItem } from "../../../../apps/fe/shared/in-progress";
import { fetchInProgress, fetchMyStats, type MyStatsWithStreak } from "../lib/backend";
import { useAuthStatus } from "../lib/use-auth-status";
import { specOf, type CertSite } from "../site";

/** ISO 形式の時刻を、日本の日付の「12/6」の形にする */
function shortDay(iso: string): string {
  return new Date(iso).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric" });
}

/** 読み込みの結果（読み込み中・成功・失敗） */
type Loaded = { state: "loading" } | { state: "ok"; stats: MyStatsWithStreak; inProgress: InProgressItem[] } | { state: "error" };

/**
 * トップの「あなたの欄」。
 *
 * @param props.site サイトの設定
 * @param props.sets 回の一覧（ID・種類・分野・番号・名前だけ。問題の ID などは渡さない）
 */
export function HomeWelcome({ site, sets }: { site: Pick<CertSite, "exam">; sets: SetRef[] }) {
  const auth = useAuthStatus();
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });
  const firstMock = sets.find((s) => s.mode === "mock");

  /*
    ログインしているかが分かったら、<html> の印（home-member）を付け外しする。
    印があると、この欄がヒーローより上に出て、ヒーローは題名と短い一文だけになる（mobile.css の 7章）。
  */
  useEffect(() => {
    if (auth === "authenticated") setHomeMember(true);
    if (auth === "unauthenticated") setHomeMember(false);
  }, [auth]);

  useEffect(() => {
    if (auth !== "authenticated") return;
    // 画面を離れたあとに答えが届いても、状態を書きかえないための印（React の決まりの書き方）
    let alive = true;
    (async () => {
      try {
        // 成績と途中の回を、同時に読む（途中の回が読めなくても、成績は出す）
        const [stats, inProgress] = await Promise.all([fetchMyStats(site.exam), fetchInProgress(site.exam).catch(() => [])]);
        if (alive) setLoaded({ state: "ok", stats, inProgress });
      } catch {
        if (alive) setLoaded({ state: "error" });
      }
    })();
    return () => {
      alive = false;
    };
  }, [auth, site.exam, sets]);

  if (auth === "configuring") return <HomeSkeleton />;
  if (auth === "unauthenticated") {
    return (
      <HomeGuestPanel
        registerHref="/login?tab=signup"
        loginHref="/login"
        startHref={firstMock ? `/sets/${firstMock.id}` : "/mock"}
        startLabel={firstMock ? `先に${firstMock.title}を解いてみる` : undefined}
      />
    );
  }
  if (loaded.state === "loading") return <HomeSkeleton />;
  if (loaded.state === "error") {
    return (
      <HomeMemberPanel>
        <p>学習の状況を読み込めませんでした。マイページで確かめられます。</p>
        <Link href="/mypage" className={`${buttonClass("secondary", "md")} mt-4`}>
          マイページへ
        </Link>
      </HomeMemberPanel>
    );
  }
  return <MemberBody site={site} sets={sets} stats={loaded.stats} inProgress={loaded.inProgress} />;
}

/**
 * ログインしているときの中身（続きから・最近の結果・次にやること）。
 *
 * @param props.site サイトの設定
 * @param props.sets 回の一覧
 * @param props.stats 本人の成績（API の答え）
 * @param props.inProgress 解いている途中の回（新しい順。なければ空）
 */
function MemberBody({
  site,
  sets,
  stats,
  inProgress,
}: {
  site: Pick<CertSite, "exam">;
  sets: SetRef[];
  stats: MyStatsWithStreak;
  inProgress: InProgressItem[];
}) {
  const resume = inProgress.length > 0;
  const spec = specOf(site);
  const titleOf = new Map(sets.map((s) => [s.id, s.title]));
  const last = stats.history[0];
  const nextMock = sets.find((s) => s.mode === "mock" && stats.bestRateBySet[s.id] === undefined);
  // 次の模擬試験が、もう途中の回に入っていれば、「続きから」と重ねて出さない
  const showNextMock = nextMock !== undefined && !inProgress.some((i) => i.setId === nextMock.id);
  const weakPractice = stats.weakestDomain === null ? undefined : sets.find((s) => s.mode === "practice" && s.domain === stats.weakestDomain);
  const weakName = spec.domains.find((d) => d.id === stats.weakestDomain)?.name;
  const { streak } = stats;

  return (
    <HomeMemberPanel
      sub={
        <span className="inline-flex items-center gap-1.5" data-testid="home-streak">
          <Icon name="flame" size={18} className="text-brand-accent-ink" />
          連続学習 <strong className="text-ink">{streak.current}日</strong>（{streak.studiedToday ? "今日は済み" : "今日はまだ"}）
        </span>
      }
    >
      <div className="space-y-4">
        {/* 続きから：途中の回（いちばん大事な操作なので、いちばん上に。1つめは大きなボタン、2つめからは小さな行） */}
        <InProgressResume items={inProgress} />

        {/* 最近の結果：最後に提出した回の正答率と、合格の目安に届いたか */}
        {last ? (
          <p data-testid="home-last-result">
            <span className="text-sm text-sub">最近の結果（{shortDay(last.submittedAt)}）</span>
            <br />
            <span className="font-bold">{titleOf.get(last.setId) ?? "受験した回"}</span>：正答率 <strong>{last.rate}%</strong>
            <span className="text-sm text-sub">
              （合格の目安 {spec.passRate}%{last.passed ? "に届いています" : "には、まだ届いていません"}）
            </span>
          </p>
        ) : (
          !resume && <p>まだ解いた記録がありません。まずは模擬試験の第1回から始めてみましょう。</p>
        )}

        {/* 次にやること：苦手な分野の練習と、まだ解いていない模擬試験（マイページの「次にやること」と同じ決まり） */}
        <div className="flex flex-wrap gap-3">
          {weakPractice && weakName && (
            <Link href={`/sets/${weakPractice.id}`} className={buttonClass(resume ? "secondary" : "primary", "md")}>
              苦手な「{weakName}」を練習する
            </Link>
          )}
          {nextMock && showNextMock && (
            <Link href={`/sets/${nextMock.id}`} className={buttonClass(weakPractice || resume ? "secondary" : "primary", "md")}>
              {nextMock.title}を解く
            </Link>
          )}
          <Link
            href="/mypage"
            className="inline-flex min-h-11 items-center gap-0.5 font-bold text-navy underline-offset-4 hover:underline"
          >
            マイページで記録を見る
            <Icon name="chevron" size={18} />
          </Link>
        </div>
      </div>
    </HomeMemberPanel>
  );
}
