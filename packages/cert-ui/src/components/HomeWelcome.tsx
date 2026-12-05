"use client";
/*
  ================================================================
  HomeWelcome：トップのヒーローのすぐ下の「あなたの欄」（AWS 認定 CLF・SAA・AIB と支援士で共通。2026-12-06）
  ================================================================
  開発者の依頼「ホームがホームっぽくないので、ログインしていれば いま取り組んでいる試験、
  ログアウトであればログインや登録を促す」に合わせた欄です。形の部品は packages/ui/src/HomeWelcome.tsx。

    確かめている間     … 骨組み（HomeSkeleton）
    ログインしていない … 登録・ログイン・登録せずに解く（HomeGuestPanel）
    ログインしている   … おかえりなさい・連続学習・続きから・最近の結果・次にやること（HomeMemberPanel）

  ■ "use client" にして、ブラウザで読む理由
    トップのページは、だれが見ても同じ HTML をサーバーで作っています。人ごとの成績をサーバーで読んで HTML に入れると、
    キャッシュを通して別の人に見えてしまうおそれがあるため、成績はページを開いたあとにブラウザから API に聞きます。
    API は、ログインしている本人の分だけを返します（認可は API の側。ここでは変えていない）。

  ■ 「続きから」
    今ある再開のしくみ（fetchResume ＝ 回ごとに、解答中のセッションがあれば途中の解答を返す）だけを使います。
    すべての回を聞くと呼び出しが多くなるので、「まだ解いていない、いちばん前の模擬試験」1回分だけを聞きます
    （途中でやめた回は、まだ提出していない＝最高の正答率がない回なので、多くの場合これに当たる）。
*/

import type { SetRef } from "@study-shiken/cert-core/next-set";
import { buttonClass } from "@study-shiken/ui/Button";
import { setHomeMember } from "@study-shiken/ui/display-prefs";
import { HomeGuestPanel, HomeMemberPanel, HomeSkeleton } from "@study-shiken/ui/HomeWelcome";
import { Icon } from "@study-shiken/ui/icons";
import Link from "next/link";
import { useEffect, useState } from "react";

import { fetchMyStats, fetchResume, type MyStatsWithStreak, type ResumableSession } from "../lib/backend";
import { useAuthStatus } from "../lib/use-auth-status";
import { specOf, type CertSite } from "../site";

/** ISO 形式の時刻を、日本の日付の「12/6」の形にする */
function shortDay(iso: string): string {
  return new Date(iso).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric" });
}

/** 読み込みの結果（読み込み中・成功・失敗） */
type Loaded = { state: "loading" } | { state: "ok"; stats: MyStatsWithStreak; resume: { set: SetRef; session: ResumableSession } | null } | { state: "error" };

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
        const stats = await fetchMyStats(site.exam);
        const nextMock = sets.find((s) => s.mode === "mock" && stats.bestRateBySet[s.id] === undefined);
        const session = nextMock ? await fetchResume(site.exam, nextMock.id).catch(() => null) : null;
        if (alive) setLoaded({ state: "ok", stats, resume: nextMock && session ? { set: nextMock, session } : null });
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
        startLabel={firstMock ? `登録せずに${firstMock.title}を解く` : "登録せずに解く"}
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
  return <MemberBody site={site} sets={sets} stats={loaded.stats} resume={loaded.resume} />;
}

/**
 * ログインしているときの中身（続きから・最近の結果・次にやること）。
 *
 * @param props.site サイトの設定
 * @param props.sets 回の一覧
 * @param props.stats 本人の成績（API の答え）
 * @param props.resume 続きから解ける回（なければ null）
 */
function MemberBody({
  site,
  sets,
  stats,
  resume,
}: {
  site: Pick<CertSite, "exam">;
  sets: SetRef[];
  stats: MyStatsWithStreak;
  resume: { set: SetRef; session: ResumableSession } | null;
}) {
  const spec = specOf(site);
  const titleOf = new Map(sets.map((s) => [s.id, s.title]));
  const last = stats.history[0];
  const nextMock = sets.find((s) => s.mode === "mock" && stats.bestRateBySet[s.id] === undefined);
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
        {/* 続きから：途中の解答がある回（いちばん大事な操作なので、いちばん上に、大きなボタンで） */}
        {resume && (
          <div className="rounded-xl border border-line bg-bg p-4" data-testid="home-resume">
            <p className="text-sm font-bold text-sub">続きから</p>
            <p className="mt-1 font-bold">{resume.set.title}</p>
            {/* 何問まで答えたか（別の行にして、数字の途中で折り返さないようにする） */}
            <p className="text-sm text-sub">
              {Object.keys(resume.session.answers).length} / {resume.session.questions.length} 問 解答済み
            </p>
            <Link href={`/sets/${resume.set.id}`} className={`${buttonClass("primary", "md")} mt-3`}>
              続きから解く
            </Link>
          </div>
        )}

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
          {nextMock && !resume && (
            <Link href={`/sets/${nextMock.id}`} className={buttonClass(weakPractice ? "secondary" : "primary", "md")}>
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
